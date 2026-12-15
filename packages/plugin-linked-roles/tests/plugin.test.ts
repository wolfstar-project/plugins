import { Client, container } from "@wolfstar/http-framework";
import apiPlugin from "../../plugin-api/src/plugin.js";
import type { ModuleContext } from "@wolfstar/kit";
import { afterEach, describe, expect, test, vi } from "vitest";
import linkedRolesModule, {
  LinkedRoles,
  linkedRoles,
  version,
  type LinkedRolesPluginOptions,
} from "../src/index.js";
import pluginDefault from "../src/plugin.js";
import { defaultCheckers, metadata, secrets } from "./fixtures/setup.js";

const settings = {
  baseUrl: "https://bot.example.com/api",
  clientSecret: secrets.clientSecret,
  stateSecret: secrets.stateSecret,
};

function createClient(
  pluginOptions: Partial<LinkedRolesPluginOptions> = {},
  clientOptions: Partial<Client["options"]> = {},
  withApi = true,
) {
  return new Client({
    discordPublicKey: "a".repeat(64),
    discordToken: "token",
    plugins: [
      withApi && apiPlugin({ automaticallyConnect: false }),
      pluginDefault({ ...settings, metadata, checkers: defaultCheckers, ...pluginOptions }),
    ],
    ...clientOptions,
  });
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("linkedRoles", () => {
  test("GIVEN the factory THEN the plugin is named", () => {
    expect(
      linkedRoles({ ...settings, metadata, checkers: defaultCheckers as never }),
    ).toMatchObject({ name: "@wolfstar/plugin-linked-roles" });
  });

  test("GIVEN a client THEN container.linkedRoles is installed with the metadata", () => {
    createClient();

    expect(container.linkedRoles).toBeInstanceOf(LinkedRoles);
    expect(container.linkedRoles.metadata.map(({ key }) => key)).toEqual([
      "level",
      "premium",
      "since",
    ]);
    expect(container.linkedRoles.verifyUrl).toBe(
      "https://bot.example.com/api/linked-roles/verify-user",
    );
  });

  test("GIVEN the application ID is not an option THEN it is the ID of the client", () => {
    createClient();

    const { url } = container.linkedRoles.createAuthorizeUrl();

    expect(new URL(url).searchParams.get("client_id")).toBe(container.client.id);
  });

  test("GIVEN checkers in ClientOptions.linkedRoles THEN they are merged over the plugin's", () => {
    const { level: _level, ...others } = defaultCheckers;

    expect(() => createClient({ checkers: others })).toThrow(
      /Missing linked roles checker for: level/,
    );
    expect(() =>
      createClient({ checkers: others }, { linkedRoles: { checkers: { level: () => 1 } } }),
    ).not.toThrow();
  });

  test("GIVEN secrets in the environment THEN they are used", () => {
    vi.stubEnv("DISCORD_CLIENT_SECRET", "from-env");
    vi.stubEnv("LINKED_ROLES_STATE_SECRET", "e".repeat(40));
    vi.stubEnv("LINKED_ROLES_BASE_URL", "https://env.example.com");

    expect(() =>
      createClient({ clientSecret: undefined, stateSecret: undefined, baseUrl: undefined }),
    ).not.toThrow();
    expect(container.linkedRoles.baseUrl).toBe("https://env.example.com");
  });

  test.each([
    ["clientSecret", /clientSecret/],
    ["stateSecret", /stateSecret/],
    ["baseUrl", /baseUrl/],
  ])("GIVEN no %s THEN the client refuses to start", (name, message) => {
    vi.stubEnv("DISCORD_CLIENT_SECRET", "");
    vi.stubEnv("LINKED_ROLES_STATE_SECRET", "");
    vi.stubEnv("LINKED_ROLES_BASE_URL", "");

    expect(() => createClient({ [name]: undefined })).toThrow(message);
  });

  test("GIVEN a state secret that is too short THEN the client refuses to start", () => {
    expect(() => createClient({ stateSecret: "short" })).toThrow(/at least 32/);
  });

  test.each([
    [
      "more than five fields",
      Array.from({ length: 6 }, (_, key) => ({
        key: `k${key}`,
        name: "n",
        description: "d",
        type: 7 as const,
      })),
      /at most 5/,
    ],
    [
      "an invalid key",
      [{ key: "Bad Key", name: "n", description: "d", type: 7 as const }],
      /must be 1 to 50/,
    ],
    [
      "a duplicate key",
      [
        { key: "a", name: "n", description: "d", type: 7 as const },
        { key: "a", name: "n", description: "d", type: 7 as const },
      ],
      /defined twice/,
    ],
  ])("GIVEN %s THEN the client refuses to start", (_name, definitions, message) => {
    expect(() => createClient({ metadata: definitions, checkers: { a: () => true } })).toThrow(
      message,
    );
  });

  test("GIVEN a deploy secret that is too short THEN the client refuses to start", () => {
    expect(() => createClient({ deploySecret: "short" })).toThrow(
      /deploySecret must be at least 32/,
    );
  });

  test("GIVEN a state TTL that is not positive THEN the client refuses to start", () => {
    expect(() => createClient({ stateTtl: 0 })).toThrow(/stateTtl/);
  });

  test("GIVEN long names THEN they are cut to Discord's limits", () => {
    createClient({
      metadata: [{ key: "a", name: "n".repeat(150), description: "d".repeat(300), type: 7 }],
      checkers: { a: () => true },
    });

    const [definition] = container.linkedRoles.metadata;
    expect(definition!.name).toHaveLength(100);
    expect(definition!.description).toHaveLength(200);
  });

  test("GIVEN a deploy secret THEN the deploy route is registered, otherwise it is not", async () => {
    expect(await registeredRoutes({})).toEqual(["linked-roles-verify", "linked-roles-callback"]);
    expect(await registeredRoutes({ deploySecret: secrets.deploySecret })).toEqual([
      "linked-roles-verify",
      "linked-roles-callback",
      "linked-roles-deploy",
    ]);
  });

  test("GIVEN no plugin-api THEN loading the client explains what is missing", async () => {
    const client = createClient({}, {}, false);
    vi.spyOn(container.stores, "has").mockReturnValue(false);

    await expect(runPreLoad(client)).rejects.toThrow(/needs @wolfstar\/plugin-api/);
  });
});

async function registeredRoutes(pluginOptions: Partial<LinkedRolesPluginOptions>) {
  const client = createClient(pluginOptions);
  const loadPiece = vi.spyOn(container.stores.get("routes"), "loadPiece").mockResolvedValue();
  await runPreLoad(client);
  return loadPiece.mock.calls.map(([entry]) => entry.name);
}

/**
 * Runs the `preLoad` hook of the plugin, which the client calls from `load()` before it loads the pieces.
 */
async function runPreLoad(client: Client) {
  const plugin = pluginDefault({ ...settings, metadata, checkers: defaultCheckers });
  await plugin.preLoad!(client, client.options);
}

describe("module", () => {
  test("GIVEN the default export THEN it is a module for framework 6.1 and later", () => {
    expect(linkedRolesModule.meta).toEqual({
      name: "@wolfstar/plugin-linked-roles",
      configKey: "linkedRoles",
      compatibility: { framework: ">=6.1.0" },
    });
  });

  test("GIVEN setup THEN it registers the runtime plugin with the options and the auto imports", async () => {
    const ctx = { addPlugin: vi.fn(), addImports: vi.fn() };
    const options = { baseUrl: "https://bot.example.com/api", metadata: [] };

    await linkedRolesModule.setup!(options, ctx as unknown as ModuleContext);

    expect(ctx.addPlugin).toHaveBeenCalledExactlyOnceWith({
      from: "@wolfstar/plugin-linked-roles/plugin",
      options,
    });
    expect(ctx.addImports).toHaveBeenCalledExactlyOnceWith("@wolfstar/plugin-linked-roles");
  });

  test("GIVEN the version THEN it is exported", () => {
    expect(typeof version).toBe("string");
  });
});

describe("register", () => {
  test("GIVEN the register entrypoint THEN it registers no plugin hook", async () => {
    const before = Client.plugins.registry.size;

    await import("../src/register.js");

    expect(Client.plugins.registry.size).toBe(before);
  });
});
