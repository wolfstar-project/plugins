import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { spawnSyncMock } = vi.hoisted(() => ({
  spawnSyncMock: vi.fn(),
}));

vi.mock("node:child_process", () => ({
  spawnSync: spawnSyncMock,
}));

import {
  deferredDependents,
  isNewPackage,
  publishWithStaging,
  splitPlan,
  type Release,
} from "../scripts/publish-with-staging.mjs";

const repoRoot = resolve(import.meta.dirname, "..");

interface SpawnCall {
  command: string;
  args: string[];
  env: NodeJS.ProcessEnv | undefined;
}

function makePublishRelease(name: string, version = "1.0.0", tag = "latest"): Release {
  return { kind: "publish", name, version, access: "public", tag };
}

function mockChildCommands({
  plan,
  versionsByPackage,
  stageStatus = 0,
  directStatus = 0,
  stagedByPackage = {},
  failuresByPackage = {},
}: {
  plan: Release[][];
  versionsByPackage: Record<string, string[] | "404">;
  stageStatus?: number;
  directStatus?: number;
  stagedByPackage?: Record<string, string[]>;
  /** How many direct publishes of a package fail before one succeeds. */
  failuresByPackage?: Record<string, number>;
}) {
  const calls: SpawnCall[] = [];
  const directAttempts: string[] = [];
  const remainingFailures = { ...failuresByPackage };
  const packedPlans: Record<string, { version: number; plan: Release[][] }> = {};

  spawnSyncMock.mockImplementation(
    (command: string, args: string[], options?: { env?: NodeJS.ProcessEnv }) => {
      calls.push({ command, args, env: options?.env ? { ...options.env } : undefined });

      if (command === "pnpm" && args[0] === "build") {
        return { status: 0, stdout: "", stderr: "" };
      }

      if (command === "npm" && args[0] === "view") {
        const pkgName = args[1];
        const entry = versionsByPackage[pkgName];
        if (entry === "404") {
          return { status: 1, stdout: "", stderr: "npm error code E404\nnpm error 404 Not Found" };
        }
        return { status: 0, stdout: JSON.stringify(entry ?? []), stderr: "" };
      }

      if (command === "npm" && args[0] === "stage" && args[1] === "list") {
        const versions = stagedByPackage[args[2]] ?? [];
        return {
          status: 0,
          stdout: JSON.stringify(versions.map((version) => ({ name: args[2], version }))),
          stderr: "",
        };
      }

      if (command === "changeset" && args[0] === "publish-plan") {
        const outIndex = args.indexOf("--output");
        const planPath = resolve(repoRoot, args[outIndex + 1]);
        writeFileSync(planPath, JSON.stringify({ version: 1, plan }));
        return { status: 0, stdout: "", stderr: "" };
      }

      if (command === "changeset" && args[0] === "pack") {
        const planIndex = args.indexOf("--from-publish-plan");
        const outIndex = args.indexOf("--out-dir");
        const planPath = resolve(repoRoot, args[planIndex + 1]);
        const outDir = args[outIndex + 1];
        packedPlans[outDir] = JSON.parse(readFileSync(planPath, "utf8"));
        mkdirSync(resolve(repoRoot, outDir), { recursive: true });
        writeFileSync(
          resolve(repoRoot, outDir, "publish-plan.json"),
          JSON.stringify(packedPlans[outDir]),
        );
        return { status: 0, stdout: "", stderr: "" };
      }

      if (command === "changeset" && args[0] === "publish") {
        if (args.includes("--stage")) {
          return { status: stageStatus, stdout: "", stderr: "" };
        }
        const dir = args[args.indexOf("--from-pack-dir") + 1];
        const packed: { plan: Release[][] } = JSON.parse(
          readFileSync(resolve(repoRoot, dir, "publish-plan.json"), "utf8"),
        );
        const names = packed.plan.flat().map((release) => release.name);
        directAttempts.push(...names);
        const failing = names.filter((name) => (remainingFailures[name] ?? 0) > 0);
        for (const name of failing) remainingFailures[name] -= 1;
        return { status: failing.length > 0 ? 1 : directStatus, stdout: "", stderr: "" };
      }

      throw new Error(`Unexpected spawnSync call: ${command} ${args.join(" ")}`);
    },
  );

  return { calls, packedPlans, directAttempts };
}

describe("isNewPackage", () => {
  it("treats empty or placeholder-only versions as new", () => {
    expect(isNewPackage([])).toBe(true);
    expect(isNewPackage(["0.0.0-stage"])).toBe(true);
    expect(isNewPackage(["0.0.0-stage", "0.0.0-bootstrap"])).toBe(true);
  });

  it("treats packages with any real release as existing", () => {
    expect(isNewPackage(["0.0.0-stage", "0.1.2"])).toBe(false);
    expect(isNewPackage(["1.0.0"])).toBe(false);
  });
});

describe("splitPlan", () => {
  it("separates staged and direct releases while keeping chunk order and tag-only entries", () => {
    const plan: Release[][] = [
      [makePublishRelease("@wolfstar/existing-a"), makePublishRelease("@wolfstar/new-a", "0.1.0")],
      [
        makePublishRelease("@wolfstar/existing-b"),
        { kind: "tag-only", name: "@wolfstar/private-example", version: "1.0.0" },
      ],
      [makePublishRelease("@wolfstar/new-b", "0.1.0")],
    ];

    expect(splitPlan(plan, new Set(["@wolfstar/new-a", "@wolfstar/new-b"]), "next")).toEqual({
      staged: [
        [makePublishRelease("@wolfstar/new-a", "0.1.0", "next")],
        [makePublishRelease("@wolfstar/new-b", "0.1.0", "next")],
      ],
      direct: [
        [makePublishRelease("@wolfstar/existing-a", "1.0.0", "next")],
        [
          makePublishRelease("@wolfstar/existing-b", "1.0.0", "next"),
          { kind: "tag-only", name: "@wolfstar/private-example", version: "1.0.0" },
        ],
      ],
    });
  });
});

describe("deferredDependents", () => {
  const plan: Release[][] = [
    [makePublishRelease("@wolfstar/new"), makePublishRelease("@wolfstar/leaf")],
    [makePublishRelease("@wolfstar/needs-new")],
    [makePublishRelease("@wolfstar/needs-needs-new")],
  ];
  const dependencies = new Map([
    ["@wolfstar/needs-new", new Set(["@wolfstar/new"])],
    ["@wolfstar/needs-needs-new", new Set(["@wolfstar/needs-new", "@wolfstar/leaf"])],
    ["@wolfstar/leaf", new Set(["left-pad"])],
  ]);

  it("defers the packages that need a new package, directly or through another deferred one", () => {
    expect(deferredDependents(plan, new Set(["@wolfstar/new"]), dependencies)).toEqual(
      new Set(["@wolfstar/needs-new", "@wolfstar/needs-needs-new"]),
    );
  });

  it("defers nothing when no planned package needs a new one", () => {
    expect(deferredDependents(plan, new Set(["@wolfstar/leaf"]), new Map())).toEqual(new Set());
  });

  it("leaves deferred packages out of both halves of the split", () => {
    const deferred = new Set(["@wolfstar/needs-new", "@wolfstar/needs-needs-new"]);
    expect(splitPlan(plan, new Set(["@wolfstar/new"]), undefined, deferred)).toEqual({
      staged: [[makePublishRelease("@wolfstar/new")]],
      direct: [[makePublishRelease("@wolfstar/leaf")]],
    });
  });
});

describe("publishWithStaging", () => {
  let originalStageToken: string | undefined;
  let originalNodeAuthToken: string | undefined;
  let exitSpy: ReturnType<typeof vi.spyOn>;
  let logSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    originalStageToken = process.env.NPM_STAGE_TOKEN;
    originalNodeAuthToken = process.env.NODE_AUTH_TOKEN;
    delete process.env.NPM_STAGE_TOKEN;
    delete process.env.NODE_AUTH_TOKEN;
    spawnSyncMock.mockReset();
    exitSpy = vi.spyOn(process, "exit").mockImplementation((code?: string | number | null) => {
      throw new Error(`process.exit(${code})`);
    });
    logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    if (originalStageToken === undefined) {
      delete process.env.NPM_STAGE_TOKEN;
    } else {
      process.env.NPM_STAGE_TOKEN = originalStageToken;
    }
    if (originalNodeAuthToken === undefined) {
      delete process.env.NODE_AUTH_TOKEN;
    } else {
      process.env.NODE_AUTH_TOKEN = originalNodeAuthToken;
    }
    exitSpy.mockRestore();
    logSpy.mockRestore();
  });

  it("runs ordinary direct publish without NODE_AUTH_TOKEN when no packages are new", () => {
    process.env.NPM_STAGE_TOKEN = "npm_stage_secret";
    process.env.NODE_AUTH_TOKEN = "npm_stray_token";

    const { calls } = mockChildCommands({
      plan: [[makePublishRelease("@wolfstar/existing")]],
      versionsByPackage: { "@wolfstar/existing": ["0.0.0-stage", "1.0.0"] },
    });

    publishWithStaging();

    expect(process.env.NPM_STAGE_TOKEN).toBeUndefined();
    const publishCall = calls.find(
      (call) => call.command === "changeset" && call.args[0] === "publish",
    );
    expect(publishCall?.args).toEqual([
      "publish",
      "--from-pack-dir",
      "node_modules/.cache/publish-with-staging/direct",
    ]);
    expect(publishCall?.env?.NODE_AUTH_TOKEN).toBeUndefined();
    expect(publishCall?.env?.NPM_STAGE_TOKEN).toBeUndefined();
    for (const call of calls) {
      expect(call.env?.NPM_STAGE_TOKEN).toBeUndefined();
      expect(call.env?.NODE_AUTH_TOKEN).toBeUndefined();
    }
  });

  it("stages new packages with NODE_AUTH_TOKEN and keeps tokens out of direct publishes", () => {
    process.env.NPM_STAGE_TOKEN = "npm_stage_secret";
    process.env.NODE_AUTH_TOKEN = "npm_stray_token";

    const { calls, packedPlans } = mockChildCommands({
      plan: [
        [
          makePublishRelease("@wolfstar/new-pkg", "0.1.0"),
          makePublishRelease("@wolfstar/existing", "2.0.0"),
        ],
      ],
      versionsByPackage: {
        "@wolfstar/new-pkg": "404",
        "@wolfstar/existing": ["1.0.0"],
      },
    });

    publishWithStaging();

    expect(process.env.NPM_STAGE_TOKEN).toBeUndefined();

    const stageCall = calls.find(
      (call) =>
        call.command === "changeset" && call.args[0] === "publish" && call.args.includes("--stage"),
    );
    expect(stageCall).toBeDefined();
    expect(stageCall?.args).toContain("--no-git-tag");
    expect(stageCall?.env?.NODE_AUTH_TOKEN).toBe("npm_stage_secret");
    expect(stageCall?.env?.NPM_STAGE_TOKEN).toBeUndefined();

    const directCall = calls.find(
      (call) =>
        call.command === "changeset" &&
        call.args[0] === "publish" &&
        !call.args.includes("--stage"),
    );
    expect(directCall).toBeDefined();
    expect(directCall?.env?.NODE_AUTH_TOKEN).toBeUndefined();
    expect(directCall?.env?.NPM_STAGE_TOKEN).toBeUndefined();

    for (const call of calls) {
      expect(call.env?.NPM_STAGE_TOKEN).toBeUndefined();
      // only the staging lookup and the staging itself carry the token
      if (call !== stageCall && !(call.command === "npm" && call.args[0] === "stage")) {
        expect(call.env?.NODE_AUTH_TOKEN).toBeUndefined();
      }
    }

    expect(packedPlans["node_modules/.cache/publish-with-staging/staged"]?.plan).toEqual([
      [makePublishRelease("@wolfstar/new-pkg", "0.1.0")],
    ]);
    expect(packedPlans["node_modules/.cache/publish-with-staging/direct"]?.plan).toEqual([
      [makePublishRelease("@wolfstar/existing", "2.0.0")],
    ]);
  });

  it("treats placeholder-only npm packages as new and warns when NPM_STAGE_TOKEN is missing", () => {
    const { calls } = mockChildCommands({
      plan: [
        [
          makePublishRelease("@wolfstar/placeholder-pkg", "0.1.0"),
          makePublishRelease("@wolfstar/existing", "1.0.1"),
        ],
      ],
      versionsByPackage: {
        "@wolfstar/placeholder-pkg": ["0.0.0-stage", "0.0.0-bootstrap"],
        "@wolfstar/existing": ["1.0.0"],
      },
    });

    publishWithStaging();

    expect(logSpy).toHaveBeenCalledWith(
      "::warning::NPM_STAGE_TOKEN is not set, so these packages with no release on npm yet are not staged: @wolfstar/placeholder-pkg",
    );
    const stageCall = calls.find(
      (call) => call.command === "changeset" && call.args.includes("--stage"),
    );
    expect(stageCall).toBeUndefined();

    const directCall = calls.find(
      (call) => call.command === "changeset" && call.args[0] === "publish",
    );
    expect(directCall).toBeDefined();
    expect(directCall?.env?.NODE_AUTH_TOKEN).toBeUndefined();
  });

  it("skips new packages during @next snapshot publishes even when NPM_STAGE_TOKEN is set", () => {
    process.env.NPM_STAGE_TOKEN = "npm_stage_secret";

    const { calls, packedPlans } = mockChildCommands({
      plan: [
        [
          makePublishRelease("@wolfstar/new-pkg", "0.0.0-next-123"),
          makePublishRelease("@wolfstar/existing", "1.0.1-next-123"),
        ],
      ],
      versionsByPackage: {
        "@wolfstar/new-pkg": "404",
        "@wolfstar/existing": ["1.0.0"],
      },
    });

    publishWithStaging({ tag: "next", gitTag: false, newPackages: "skip" });

    expect(logSpy).toHaveBeenCalledWith(
      "::notice::Skipping packages that have no release on npm yet: @wolfstar/new-pkg",
    );
    expect(
      calls.find((call) => call.command === "changeset" && call.args.includes("--stage")),
    ).toBeUndefined();

    const directCall = calls.find(
      (call) => call.command === "changeset" && call.args[0] === "publish",
    );
    expect(directCall?.args).toContain("--no-git-tag");
    expect(directCall?.env?.NODE_AUTH_TOKEN).toBeUndefined();
    expect(packedPlans["node_modules/.cache/publish-with-staging/direct"]?.plan).toEqual([
      [makePublishRelease("@wolfstar/existing", "1.0.1-next-123", "next")],
    ]);
  });

  it("does not publish or stage when snapshot only has new packages", () => {
    const { calls } = mockChildCommands({
      plan: [[makePublishRelease("@wolfstar/new-pkg", "0.0.0-next-123")]],
      versionsByPackage: {
        "@wolfstar/new-pkg": "404",
      },
    });

    publishWithStaging({ tag: "next", gitTag: false, newPackages: "skip" });

    expect(
      calls.filter((call) => call.command === "changeset" && call.args[0] === "publish"),
    ).toHaveLength(0);
  });

  it("leaves a real version a failed release left unpublished out of the @next snapshot", () => {
    const { calls, packedPlans } = mockChildCommands({
      plan: [
        [makePublishRelease("@wolfstar/changed", "1.0.1-next-123")],
        [makePublishRelease("@wolfstar/leftover", "2.0.0")],
      ],
      versionsByPackage: {
        "@wolfstar/changed": ["1.0.0"],
        "@wolfstar/leftover": ["1.9.0"],
      },
    });

    publishWithStaging({ tag: "next", gitTag: false, newPackages: "skip", snapshotOnly: true });

    expect(logSpy).toHaveBeenCalledWith(
      "::warning::Leaving releases that are not `next` snapshots to the release job: @wolfstar/leftover@2.0.0",
    );
    const publishCalls = calls.filter(
      (call) => call.command === "changeset" && call.args[0] === "publish",
    );
    expect(publishCalls).toHaveLength(1);
    expect(publishCalls[0]?.args).toContain("--from-pack-dir");
    expect(packedPlans["node_modules/.cache/publish-with-staging/direct"]?.plan).toEqual([
      [makePublishRelease("@wolfstar/changed", "1.0.1-next-123", "next")],
    ]);
  });

  it("publishes nothing when the @next snapshot plan holds only real versions", () => {
    const { calls } = mockChildCommands({
      plan: [[makePublishRelease("@wolfstar/leftover", "2.0.0")]],
      versionsByPackage: { "@wolfstar/leftover": ["1.9.0"] },
    });

    publishWithStaging({ tag: "next", gitTag: false, newPackages: "skip", snapshotOnly: true });

    expect(
      calls.filter((call) => call.command === "changeset" && call.args[0] === "publish"),
    ).toHaveLength(0);
  });

  it("still publishes existing packages before exiting non-zero if staging fails", () => {
    process.env.NPM_STAGE_TOKEN = "npm_stage_secret";

    const { calls } = mockChildCommands({
      plan: [
        [
          makePublishRelease("@wolfstar/new-pkg", "0.1.0"),
          makePublishRelease("@wolfstar/existing", "1.0.1"),
        ],
      ],
      versionsByPackage: {
        "@wolfstar/new-pkg": "404",
        "@wolfstar/existing": ["1.0.0"],
      },
      stageStatus: 2,
    });

    expect(() => publishWithStaging()).toThrow("process.exit(2)");
    expect(
      calls.filter((call) => call.command === "changeset" && call.args[0] === "publish"),
    ).toHaveLength(2);
  });

  it("throws when npm view fails with a non-404 error", () => {
    mockChildCommands({
      plan: [[makePublishRelease("@wolfstar/existing", "1.0.1")]],
      versionsByPackage: {},
    });
    spawnSyncMock.mockImplementationOnce((command: string, args: string[]) => {
      if (command === "changeset" && args[0] === "publish-plan") {
        const outIndex = args.indexOf("--output");
        writeFileSync(
          resolve(repoRoot, args[outIndex + 1]),
          JSON.stringify({ version: 1, plan: [[makePublishRelease("@wolfstar/existing")]] }),
        );
        return { status: 0, stdout: "", stderr: "" };
      }
      throw new Error(`Unexpected: ${command}`);
    });
    spawnSyncMock.mockImplementationOnce(() => ({
      status: 1,
      stdout: "",
      stderr: "npm error code E500\nnpm error Internal Server Error",
    }));

    expect(() => publishWithStaging()).toThrow(
      "Could not read the versions of @wolfstar/existing from the registry",
    );
  });

  it("holds back a package that needs a new package until that package has a release", () => {
    process.env.NPM_STAGE_TOKEN = "npm_stage_secret";

    const { packedPlans } = mockChildCommands({
      plan: [
        [makePublishRelease("@wolfstar/new-pkg", "0.1.0")],
        [makePublishRelease("@wolfstar/needs-new", "1.0.1")],
        [makePublishRelease("@wolfstar/free", "1.0.1")],
      ],
      versionsByPackage: {
        "@wolfstar/new-pkg": "404",
        "@wolfstar/needs-new": ["1.0.0"],
        "@wolfstar/free": ["1.0.0"],
      },
    });

    publishWithStaging({
      dependencies: new Map([["@wolfstar/needs-new", new Set(["@wolfstar/new-pkg"])]]),
    });

    expect(packedPlans["node_modules/.cache/publish-with-staging/direct"]?.plan).toEqual([
      [makePublishRelease("@wolfstar/free", "1.0.1")],
    ]);
    expect(logSpy).toHaveBeenCalledWith(
      "::notice::Deferring packages that need a package with no release on npm yet, until it has one: @wolfstar/needs-new",
    );
  });

  it("does not stage a version that already waits for approval", () => {
    process.env.NPM_STAGE_TOKEN = "npm_stage_secret";

    const { calls } = mockChildCommands({
      plan: [
        [
          makePublishRelease("@wolfstar/new-pkg", "0.1.0"),
          makePublishRelease("@wolfstar/existing", "1.0.1"),
        ],
      ],
      versionsByPackage: {
        "@wolfstar/new-pkg": ["0.0.0-stage"],
        "@wolfstar/existing": ["1.0.0"],
      },
      stagedByPackage: { "@wolfstar/new-pkg": ["0.1.0"] },
    });

    publishWithStaging({ dependencies: new Map() });

    expect(
      calls.find((call) => call.command === "changeset" && call.args.includes("--stage")),
    ).toBeUndefined();
    expect(logSpy).toHaveBeenCalledWith(
      "::notice::Some new packages are already staged and wait for approval.",
    );
    expect(
      calls.filter((call) => call.command === "changeset" && call.args[0] === "publish"),
    ).toHaveLength(1);
  });

  it("names the token in an error annotation when staging fails", () => {
    process.env.NPM_STAGE_TOKEN = "npm_stage_secret";

    mockChildCommands({
      plan: [[makePublishRelease("@wolfstar/new-pkg", "0.1.0")]],
      versionsByPackage: { "@wolfstar/new-pkg": "404" },
      stageStatus: 1,
    });

    expect(() => publishWithStaging({ dependencies: new Map() })).toThrow("process.exit(1)");
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringContaining("::error::Staging @wolfstar/new-pkg failed"),
    );
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining("NPM_STAGE_TOKEN"));
  });

  it("retries only the packages that failed", () => {
    const { directAttempts } = mockChildCommands({
      plan: [[makePublishRelease("@wolfstar/fine"), makePublishRelease("@wolfstar/flaky")]],
      versionsByPackage: { "@wolfstar/fine": ["0.9.0"], "@wolfstar/flaky": ["0.9.0"] },
      failuresByPackage: { "@wolfstar/flaky": 1 },
    });

    publishWithStaging({ dependencies: new Map(), retryDelayMs: 0 });

    expect(directAttempts).toEqual(["@wolfstar/fine", "@wolfstar/flaky", "@wolfstar/flaky"]);
  });

  it("publishes the later chunks and names the package that never publishes", () => {
    const { directAttempts } = mockChildCommands({
      plan: [[makePublishRelease("@wolfstar/broken")], [makePublishRelease("@wolfstar/later")]],
      versionsByPackage: { "@wolfstar/broken": ["0.9.0"], "@wolfstar/later": ["0.9.0"] },
      failuresByPackage: { "@wolfstar/broken": Infinity },
    });

    expect(() => publishWithStaging({ dependencies: new Map(), retryDelayMs: 0 })).toThrow(
      "process.exit(1)",
    );

    expect(directAttempts).toEqual([
      "@wolfstar/broken",
      "@wolfstar/later",
      "@wolfstar/broken",
      "@wolfstar/broken",
    ]);
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringMatching(/^::error::.*@wolfstar\/broken@1\.0\.0/),
    );
  });

  it("holds a dependent back until the package it needs is published", () => {
    const { directAttempts } = mockChildCommands({
      plan: [[makePublishRelease("@wolfstar/base")], [makePublishRelease("@wolfstar/dependent")]],
      versionsByPackage: { "@wolfstar/base": ["0.9.0"], "@wolfstar/dependent": ["0.9.0"] },
      failuresByPackage: { "@wolfstar/base": 1 },
    });

    publishWithStaging({
      dependencies: new Map([["@wolfstar/dependent", new Set(["@wolfstar/base"])]]),
      retryDelayMs: 0,
    });

    expect(directAttempts).toEqual(["@wolfstar/base", "@wolfstar/base", "@wolfstar/dependent"]);
  });

  it("gives a held back dependent its own attempts", () => {
    const { directAttempts } = mockChildCommands({
      plan: [[makePublishRelease("@wolfstar/base")], [makePublishRelease("@wolfstar/dependent")]],
      versionsByPackage: { "@wolfstar/base": ["0.9.0"], "@wolfstar/dependent": ["0.9.0"] },
      failuresByPackage: { "@wolfstar/base": 2, "@wolfstar/dependent": 1 },
    });

    publishWithStaging({
      dependencies: new Map([["@wolfstar/dependent", new Set(["@wolfstar/base"])]]),
      retryDelayMs: 0,
    });

    expect(directAttempts).toEqual([
      "@wolfstar/base",
      "@wolfstar/base",
      "@wolfstar/base",
      "@wolfstar/dependent",
      "@wolfstar/dependent",
    ]);
  });

  it("never publishes a dependent of a package that keeps failing", () => {
    const { directAttempts } = mockChildCommands({
      plan: [[makePublishRelease("@wolfstar/base")], [makePublishRelease("@wolfstar/dependent")]],
      versionsByPackage: { "@wolfstar/base": ["0.9.0"], "@wolfstar/dependent": ["0.9.0"] },
      failuresByPackage: { "@wolfstar/base": Infinity },
    });

    expect(() =>
      publishWithStaging({
        dependencies: new Map([["@wolfstar/dependent", new Set(["@wolfstar/base"])]]),
        retryDelayMs: 0,
      }),
    ).toThrow("process.exit(1)");

    expect(directAttempts).toEqual(["@wolfstar/base", "@wolfstar/base", "@wolfstar/base"]);
    expect(logSpy).toHaveBeenCalledWith(
      expect.stringMatching(/^::error::Not published: @wolfstar\/base@1\.0\.0\. /),
    );
    expect(logSpy).toHaveBeenCalledWith(
      "::warning::Held back, because they need a package that was not published: @wolfstar/dependent@1.0.0",
    );
  });

  it("runs pnpm build without NPM_STAGE_TOKEN or NODE_AUTH_TOKEN when build is enabled", () => {
    process.env.NPM_STAGE_TOKEN = "npm_stage_secret";
    process.env.NODE_AUTH_TOKEN = "npm_stray_token";

    const { calls } = mockChildCommands({
      plan: [[makePublishRelease("@wolfstar/new-pkg", "0.1.0")]],
      versionsByPackage: {
        "@wolfstar/new-pkg": "404",
      },
    });

    publishWithStaging({ build: true });

    const buildCall = calls.find((call) => call.command === "pnpm" && call.args[0] === "build");
    expect(buildCall).toBeDefined();
    expect(buildCall?.env?.NPM_STAGE_TOKEN).toBeUndefined();
    expect(buildCall?.env?.NODE_AUTH_TOKEN).toBeUndefined();
    expect(calls.indexOf(buildCall!)).toBe(0);

    const stageCall = calls.find(
      (call) => call.command === "changeset" && call.args.includes("--stage"),
    );
    expect(stageCall?.env?.NODE_AUTH_TOKEN).toBe("npm_stage_secret");
  });

  it("exits without running publish-plan if pnpm build fails", () => {
    const calls: SpawnCall[] = [];
    spawnSyncMock.mockImplementationOnce(
      (command: string, args: string[], options?: { env?: NodeJS.ProcessEnv }) => {
        calls.push({ command, args, env: options?.env ? { ...options.env } : undefined });
        return { status: 1, stdout: "", stderr: "" };
      },
    );

    expect(() => publishWithStaging({ build: true })).toThrow("process.exit(1)");
    expect(calls).toHaveLength(1);
    expect(calls[0]?.command).toBe("pnpm");
  });
});
