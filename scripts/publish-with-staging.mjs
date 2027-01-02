import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { publishWithRetry } from "./run-with-retry.mjs";

const rootDir = new URL("../", import.meta.url);
const workDir = "node_modules/.cache/publish-with-staging";

/**
 * `npm stage publish` of a package that does not exist yet makes npm register a public
 * `0.0.0-stage` placeholder (and a maintainer may have added a `0.0.0-bootstrap` one) so the
 * name can get a Trusted Publisher. A package whose only versions are such placeholders has
 * never had a real release.
 */
const PLACEHOLDER_VERSION = /^0\.0\.0-/;

/**
 * @typedef {{ kind: 'publish', name: string, version: string, access: string, tag: string } | { kind: 'tag-only', name: string, version: string }} Release
 */

/**
 * A package is new when the registry knows no version of it other than the placeholders.
 *
 * @param {readonly string[]} versions
 * @returns {boolean}
 */
export function isNewPackage(versions) {
  return versions.every((version) => PLACEHOLDER_VERSION.test(version));
}

/**
 * Names of the packages in `plan` that need a new package (or, transitively, a package that needs
 * one) to be installable: publishing them while their dependency is only staged or skipped would
 * release a version nobody can install. They wait until a later run, once the dependency has a real
 * release. Only `dependencies`, `optionalDependencies` and non-optional `peerDependencies` count.
 *
 * @param {Release[][]} plan
 * @param {ReadonlySet<string>} newPackages
 * @param {ReadonlyMap<string, ReadonlySet<string>>} dependencies what each workspace package requires
 * @returns {Set<string>}
 */
export function deferredDependents(plan, newPackages, dependencies) {
  const planned = plan
    .flat()
    .filter((release) => release.kind === "publish")
    .map((release) => release.name);
  const blocked = new Set(newPackages);
  const deferred = new Set();
  let changed = true;
  while (changed) {
    changed = false;
    for (const name of planned) {
      if (blocked.has(name)) continue;
      const required = dependencies.get(name);
      if (required && [...required].some((dependency) => blocked.has(dependency))) {
        blocked.add(name);
        deferred.add(name);
        changed = true;
      }
    }
  }
  return deferred;
}

/**
 * What each package of the workspace (`packages/*`) requires from the others at install time.
 *
 * @returns {Map<string, Set<string>>}
 */
export function readWorkspaceDependencies() {
  const dependencies = new Map();
  const packagesDir = new URL("packages/", rootDir);
  if (!existsSync(packagesDir)) return dependencies;
  for (const entry of readdirSync(packagesDir, { withFileTypes: true })) {
    const manifest = new URL(`packages/${entry.name}/package.json`, rootDir);
    if (!entry.isDirectory() || !existsSync(manifest)) continue;
    const json = JSON.parse(readFileSync(manifest, "utf8"));
    const optionalPeers = Object.entries(json.peerDependenciesMeta ?? {})
      .filter(([, meta]) => meta?.optional)
      .map(([name]) => name);
    dependencies.set(
      json.name,
      new Set([
        ...Object.keys(json.dependencies ?? {}),
        ...Object.keys(json.optionalDependencies ?? {}),
        ...Object.keys(json.peerDependencies ?? {}).filter((name) => !optionalPeers.includes(name)),
      ]),
    );
  }
  return dependencies;
}

/**
 * Splits a Changesets publish plan (chunks of releases, ordered by dependency) in two, keeping the
 * chunk order. The `tag-only` releases of private packages stay with the packages that publish
 * directly, and an optional `tag` replaces the dist-tag of every `publish` release. Packages in
 * `deferred` are left out of both halves.
 *
 * @param {Release[][]} plan
 * @param {ReadonlySet<string>} newPackages
 * @param {string} [tag]
 * @param {ReadonlySet<string>} [deferred]
 * @returns {{ staged: Release[][], direct: Release[][] }}
 */
export function splitPlan(plan, newPackages, tag, deferred = new Set()) {
  const withTag = (/** @type {Release} */ release) =>
    tag && release.kind === "publish" ? { ...release, tag } : release;
  const keep = (/** @type {(release: Release) => boolean} */ filter) =>
    plan.map((chunk) => chunk.filter(filter).map(withTag)).filter((chunk) => chunk.length > 0);

  return {
    staged: keep((release) => release.kind === "publish" && newPackages.has(release.name)),
    direct: keep(
      (release) =>
        release.kind === "tag-only" ||
        (!newPackages.has(release.name) && !deferred.has(release.name)),
    ),
  };
}

/**
 * Whether a release is a snapshot of `tag` (`1.2.3-next-20260816123456`), not a real version.
 *
 * @param {Release} release
 * @param {string} tag
 * @returns {boolean}
 */
function isSnapshotOf(release, tag) {
  return release.version.includes(`-${tag}-`);
}

/**
 * Keeps only the `tag` snapshots of a publish plan, and names the `publish` releases it drops.
 *
 * `changeset version --snapshot` rewrites only the packages with a pending changeset. A real version
 * that a failed release left unpublished stays in the plan, so a snapshot publish would release it
 * under the snapshot dist-tag, with no git tag. The release job would then find it on npm and never
 * move `latest` to it.
 *
 * @param {Release[][]} plan
 * @param {string} tag
 * @returns {{ plan: Release[][], dropped: Release[] }}
 */
export function snapshotPlan(plan, tag) {
  const isDropped = (/** @type {Release} */ release) =>
    release.kind === "publish" && !isSnapshotOf(release, tag);
  return {
    plan: plan
      .map((chunk) => chunk.filter((release) => !isDropped(release)))
      .filter((chunk) => chunk.length > 0),
    dropped: plan.flat().filter(isDropped),
  };
}

/**
 * Builds a child-process environment without `NPM_STAGE_TOKEN` or `NODE_AUTH_TOKEN`, merging
 * `extra` only when explicitly requested (the one `--stage` invocation).
 *
 * @param {NodeJS.ProcessEnv} [extra]
 * @returns {NodeJS.ProcessEnv}
 */
function envWithoutTokens(extra) {
  const env = { ...process.env };
  delete env.NPM_STAGE_TOKEN;
  delete env.NODE_AUTH_TOKEN;
  return extra ? { ...env, ...extra } : env;
}

/**
 * Versions the registry has for a package, empty when it is not there at all.
 *
 * @param {string} name
 * @returns {string[]}
 */
function registryVersions(name) {
  const { status, stdout, stderr, error } = spawnSync("npm", ["view", name, "versions", "--json"], {
    cwd: rootDir,
    encoding: "utf8",
    shell: process.platform === "win32",
    env: envWithoutTokens(),
  });
  if (error) throw error;
  if (status === 0) {
    const versions = JSON.parse(stdout || "[]");
    return Array.isArray(versions) ? versions : [versions];
  }
  if (/E404|404 Not Found/.test(`${stdout}\n${stderr}`)) return [];
  throw new Error(`Could not read the versions of ${name} from the registry:\n${stderr || stdout}`);
}

/**
 * @param {string} command
 * @param {string[]} args
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {number}
 */
function runCommand(command, args, env) {
  const { status, error } = spawnSync(command, args, {
    cwd: rootDir,
    stdio: "inherit",
    shell: process.platform === "win32",
    env: envWithoutTokens(env),
  });
  if (error) throw error;
  return status ?? 1;
}

/**
 * @param {string} command
 * @param {string[]} args
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {void}
 */
function runOrExit(command, args, env) {
  const status = runCommand(command, args, env);
  if (status !== 0) process.exit(status);
}

/**
 * Whether `version` of `name` already waits for approval. Staging it again would hit the registry's
 * unique version index, so a release run that follows another one must not try. A failed lookup is
 * not an answer: the version is staged and a real conflict surfaces from there.
 *
 * @param {string} name
 * @param {string} version
 * @param {string} token
 * @returns {boolean}
 */
function alreadyStaged(name, version, token) {
  const { status, stdout } = spawnSync("npm", ["stage", "list", name, "--json"], {
    cwd: rootDir,
    encoding: "utf8",
    shell: process.platform === "win32",
    env: envWithoutTokens({ NODE_AUTH_TOKEN: token }),
  });
  return status === 0 && String(stdout).includes(`"${version}"`);
}

/**
 * Packs the releases of a plan into `dir`, so `changeset publish --from-pack-dir` can publish them.
 *
 * @param {Release[][]} plan
 * @param {string} dir
 * @returns {void}
 */
function packPlan(plan, dir) {
  const planFile = `${dir}.plan.json`;
  writeFileSync(new URL(planFile, rootDir), JSON.stringify({ version: 1, plan }, undefined, 2));
  runOrExit("changeset", ["pack", "--from-publish-plan", planFile, "--out-dir", dir]);
}

/**
 * Publishes the releases of a plan through OIDC, each in its own `changeset publish`, see
 * {@link publishWithRetry}. They are packed once, so a retry publishes the same tarball.
 *
 * @param {Release[][]} plan
 * @param {{ gitTag: boolean, dependencies: ReadonlyMap<string, ReadonlySet<string>>, retryDelayMs?: number }} options
 * @returns {{ failed: Release[], held: Release[] }} the releases that were not published
 */
function publishDirect(plan, { gitTag, dependencies, retryDelayMs }) {
  if (plan.length === 0) return { failed: [], held: [] };
  const dir = `${workDir}/direct`;
  packPlan(plan, dir);
  const packedPlanFile = new URL(`${dir}/publish-plan.json`, rootDir);
  /** @type {{ version: number, plan: Release[][] }} */
  const packed = JSON.parse(readFileSync(packedPlanFile, "utf8"));

  return publishWithRetry(
    packed.plan.flat(),
    (release) => {
      writeFileSync(packedPlanFile, JSON.stringify({ ...packed, plan: [[release]] }, undefined, 2));
      const args = ["publish", "--from-pack-dir", dir, ...(gitTag ? [] : ["--no-git-tag"])];
      return runCommand("changeset", args) === 0;
    },
    { dependencies, delayMs: retryDelayMs },
  );
}

/**
 * Publishes the pending releases the way `changeset publish` does, except that a package with no
 * real release on npm yet is staged instead of published.
 *
 * A package that is not on npm cannot have a Trusted Publisher, so the OIDC token of the job cannot
 * publish it. Staging does not need 2FA and creates the package (with a public `0.0.0-stage`
 * placeholder); a maintainer then approves the staged version on npmjs.com, or configures the Trusted
 * Publisher and lets a later run publish it directly. A new package is staged with the token in
 * `NPM_STAGE_TOKEN` only, never with the one the other packages are published with (none: OIDC).
 *
 * @param {{ tag?: string, gitTag?: boolean, newPackages?: 'stage' | 'skip', snapshotOnly?: boolean, build?: boolean, dependencies?: ReadonlyMap<string, ReadonlySet<string>>, retryDelayMs?: number }} [options] `newPackages`
 * `skip` leaves a new package out instead of staging it (what a `@next` snapshot does: it would pile up
 * one staged version per push). `snapshotOnly` publishes only the snapshots of `tag`, see
 * {@link snapshotPlan}. `build` runs `pnpm build` after stripping `NPM_STAGE_TOKEN`.
 * `dependencies` replaces what is read from `packages/*`/package.json (for tests). A package that needs a
 * new package is deferred with it, see {@link deferredDependents}. `retryDelayMs` is the pause before
 * failed releases are published again.
 * @returns {void}
 */
export function publishWithStaging({
  tag,
  gitTag = true,
  newPackages = "stage",
  snapshotOnly = false,
  build = false,
  dependencies = readWorkspaceDependencies(),
  retryDelayMs,
} = {}) {
  const token = process.env.NPM_STAGE_TOKEN;
  // Drop from process.env immediately so build scripts, non-staging steps, and child commands cannot read it.
  delete process.env.NPM_STAGE_TOKEN;

  if (build) {
    runOrExit("pnpm", ["build"]);
  }

  const planFile = `${workDir}/plan.json`;
  mkdirSync(new URL(workDir, rootDir), { recursive: true });
  try {
    runOrExit("changeset", ["publish-plan", "--output", planFile]);
    /** @type {Release[][]} */
    const fullPlan = JSON.parse(readFileSync(new URL(planFile, rootDir), "utf8")).plan;
    const { plan, dropped } =
      snapshotOnly && tag ? snapshotPlan(fullPlan, tag) : { plan: fullPlan, dropped: [] };
    if (dropped.length > 0) {
      const droppedList = dropped.map((release) => `${release.name}@${release.version}`).join(", ");
      console.log(
        `::warning::Leaving releases that are not \`${tag}\` snapshots to the release job: ${droppedList}`,
      );
    }

    const names = [
      ...new Set(
        plan
          .flat()
          .filter((release) => release.kind === "publish")
          .map((release) => release.name),
      ),
    ];
    const isNew = new Set(names.filter((name) => isNewPackage(registryVersions(name))));

    const deferred = deferredDependents(plan, isNew, dependencies);
    const { staged, direct } = splitPlan(plan, isNew, tag, deferred);
    const newList = [...isNew].join(", ");
    if (deferred.size > 0) {
      console.log(
        `::notice::Deferring packages that need a package with no release on npm yet, until it has one: ${[...deferred].join(", ")}`,
      );
    }
    let stageStatus = 0;

    if (isNew.size === 0) {
      // Nothing to stage: the plan was only filtered.
    } else if (newPackages === "skip") {
      console.log(`::notice::Skipping packages that have no release on npm yet: ${newList}`);
    } else if (!token) {
      console.log(
        `::warning::NPM_STAGE_TOKEN is not set, so these packages with no release on npm yet are not staged: ${newList}`,
      );
    } else {
      const pending = staged
        .map((chunk) =>
          chunk.filter(
            (release) =>
              release.kind !== "publish" || !alreadyStaged(release.name, release.version, token),
          ),
        )
        .filter((chunk) => chunk.length > 0);
      if (pending.flat().length < staged.flat().length) {
        console.log("::notice::Some new packages are already staged and wait for approval.");
      }
      if (pending.length > 0) {
        const dir = `${workDir}/staged`;
        packPlan(pending, dir);
        // Never tag a release nobody has approved yet.
        stageStatus = runCommand(
          "changeset",
          ["publish", "--from-pack-dir", dir, "--stage", "--no-git-tag"],
          { NODE_AUTH_TOKEN: token },
        );
        if (stageStatus !== 0) {
          console.log(
            `::error::Staging ${newList} failed. Check that NPM_STAGE_TOKEN has not expired and can write these packages. The other packages still publish through OIDC, but the release step fails.`,
          );
        }
      }
    }

    const { failed, held } = publishDirect(direct, { gitTag, dependencies, retryDelayMs });
    const listOf = (/** @type {Release[]} */ releases) =>
      releases.map((release) => `${release.name}@${release.version}`).join(", ");
    if (held.length > 0) {
      console.log(
        `::warning::Held back, because they need a package that was not published: ${listOf(held)}`,
      );
    }
    if (failed.length > 0) {
      console.log(
        `::error::Not published: ${listOf(failed)}. If npm answers 404 on every attempt, check the Trusted Publisher of the package on npmjs.com.`,
      );
      process.exit(1);
    }
    if (stageStatus !== 0) process.exit(stageStatus);
  } finally {
    rmSync(new URL(workDir, rootDir), { recursive: true, force: true });
  }
}
