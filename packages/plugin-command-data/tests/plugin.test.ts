import { Client, container, Logger } from "@wolfstar/http-framework";
import apiPlugin from "@wolfstar/plugin-api/plugin";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import pluginDefault from "../src/plugin.js";
import { commandData, type CommandDataPluginOptions } from "../src/index.js";

const token = "s3cret-token";
const local = [
  { name: "ping", description: "Pong", type: 1 },
  { name: "Inspect", type: 2 },
];
const remote = [{ id: "1", application_id: "2", version: "3", name: "ping", type: 1 }];

let running: Client[] = [];

/**
 * Creates a client with the API plugin and the command data plugin, flushes the queued pieces and starts listening on
 * a random port.
 */
async function start(options: CommandDataPluginOptions = { auth: token }, prefix?: string) {
  const client = new Client({
    discordPublicKey: "a".repeat(64),
    discordToken: "bot-token",
    plugins: [
      apiPlugin({
        prefix,
        automaticallyConnect: false,
        listenOptions: { port: 0, host: "127.0.0.1" },
      }),
      commandData(options),
    ],
  });
  running.push(client);

  // `loadPiece` only queues the pieces; flushing them is `client.load()`'s job.
  await new Promise((resolve) => setImmediate(resolve));
  await container.stores.load();
  await container.server.connect();

  const address = container.server.server.address();
  if (address === null || typeof address === "string") throw new Error("Expected an AddressInfo");
  return `http://127.0.0.1:${address.port}`;
}

const bearer = (value = token) => ({ headers: { Authorization: `Bearer ${value}` } });

let toJSON: ReturnType<typeof vi.spyOn>;
let fetchDeployed: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  toJSON = vi.spyOn(container.applicationCommandRegistry, "toJSON").mockReturnValue(local as never);
  fetchDeployed = vi
    .spyOn(container.applicationCommandRegistry, "fetchDeployed")
    .mockResolvedValue(remote as never);
});

afterEach(async () => {
  await Promise.all(running.splice(0).map(() => container.server.disconnect()));
  vi.restoreAllMocks();
});

describe("commandData", () => {
  test("GIVEN the plugin subpath THEN its default export is the factory", () => {
    expect(pluginDefault).toBe(commandData);
    expect(commandData({ auth: token }).name).toBe("@wolfstar/plugin-command-data");
  });

  test("GIVEN a token with surrounding whitespace THEN it is matched trimmed", async () => {
    const baseUrl = await start({ auth: `${token}\n` });

    expect((await fetch(`${baseUrl}/commands`, bearer())).status).toBe(200);
  });

  test("GIVEN no auth option THEN setup throws", () => {
    expect(() => commandData()).toThrow(TypeError);
    expect(() => commandData({})).toThrow(/requires the `auth` option/);
    expect(() => commandData({ auth: "  " })).toThrow(TypeError);
  });

  test("GIVEN a negative or non-finite cache ttl THEN setup throws", () => {
    expect(() => commandData({ auth: token, deployedCacheTtl: -1 })).toThrow(TypeError);
    expect(() => commandData({ auth: token, deployedCacheTtl: Number.NaN })).toThrow(TypeError);
  });

  test("GIVEN the plugin without the API plugin THEN the client throws", () => {
    container.stores.delete("routes");

    expect(
      () =>
        new Client({
          discordPublicKey: "a".repeat(64),
          discordToken: "bot-token",
          plugins: [commandData({ auth: token })],
        }),
    ).toThrow(/list the API plugin before it/);
  });

  test("GIVEN the API plugin alone THEN nothing is mounted", async () => {
    const client = new Client({
      discordPublicKey: "a".repeat(64),
      discordToken: "bot-token",
      plugins: [
        apiPlugin({ automaticallyConnect: false, listenOptions: { port: 0, host: "127.0.0.1" } }),
      ],
    });
    running.push(client);
    await new Promise((resolve) => setImmediate(resolve));
    await container.stores.load();
    await container.server.connect();
    const address = container.server.server.address() as { port: number };

    for (const path of ["/commands", "/commands/deployed"]) {
      expect((await fetch(`http://127.0.0.1:${address.port}${path}`, bearer())).status).toBe(404);
    }
  });

  test("GIVEN auth: false THEN a warning is logged and the routes are open", async () => {
    // The warning is logged while the client installs the plugin, before `container.logger` can be spied on.
    const warn = vi.spyOn(Logger.prototype, "warn").mockImplementation(() => {});

    const baseUrl = await start({ auth: false });

    expect(warn).toHaveBeenCalledWith(expect.stringContaining("`auth` is disabled"));
    expect((await fetch(`${baseUrl}/commands`)).status).toBe(200);
    expect((await fetch(`${baseUrl}/commands/deployed`)).status).toBe(200);
  });
});

describe("local view", () => {
  test("GIVEN a valid token THEN the response is the registration payloads and Discord is not called", async () => {
    const baseUrl = await start();

    const response = await fetch(`${baseUrl}/commands`, bearer());

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual(local);
    expect(toJSON).toHaveBeenCalledOnce();
    expect(fetchDeployed).not.toHaveBeenCalled();
  });

  test("GIVEN the API prefix and a custom route THEN both are applied", async () => {
    const baseUrl = await start({ auth: token, route: "bot/commands/" }, "/api");

    expect((await fetch(`${baseUrl}/api/bot/commands`, bearer())).status).toBe(200);
    expect((await fetch(`${baseUrl}/api/bot/commands/deployed`, bearer())).status).toBe(200);
    expect((await fetch(`${baseUrl}/commands`, bearer())).status).toBe(404);
  });
});

describe.each(["/commands", "/commands/deployed"])("authentication on %s", (path) => {
  test("GIVEN no Authorization header THEN it answers 401 and reads nothing", async () => {
    const baseUrl = await start();

    const response = await fetch(`${baseUrl}${path}`);

    expect(response.status).toBe(401);
    expect(response.headers.get("www-authenticate")).toBe("Bearer");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(toJSON).not.toHaveBeenCalled();
    expect(fetchDeployed).not.toHaveBeenCalled();
  });

  test("GIVEN a malformed Authorization header THEN it answers 401", async () => {
    const baseUrl = await start();

    for (const value of [token, `Basic ${token}`, "Bearer", `Bearer a ${token}`]) {
      const response = await fetch(`${baseUrl}${path}`, { headers: { Authorization: value } });
      expect(response.status, value).toBe(401);
    }
  });

  test("GIVEN a wrong token THEN it answers 403 and reads nothing", async () => {
    const baseUrl = await start();

    for (const value of ["wrong", `${token}x`, token.slice(1)]) {
      const response = await fetch(`${baseUrl}${path}`, bearer(value));
      expect(response.status, value).toBe(403);
      expect(await response.text()).not.toContain(token);
    }
    expect(toJSON).not.toHaveBeenCalled();
    expect(fetchDeployed).not.toHaveBeenCalled();
  });

  test("GIVEN an authorize function THEN its answer decides", async () => {
    const authorize = vi.fn(
      async (request: { headers: Record<string, unknown> }) =>
        request.headers["x-dashboard"] === "yes",
    );
    const baseUrl = await start({ auth: authorize as never });

    expect((await fetch(`${baseUrl}${path}`)).status).toBe(403);
    expect((await fetch(`${baseUrl}${path}`, { headers: { "X-Dashboard": "yes" } })).status).toBe(
      200,
    );
  });

  test("GIVEN an authorize function that throws THEN it fails closed with a 500", async () => {
    const baseUrl = await start({
      auth: () => {
        throw new Error("directory down");
      },
    });
    const fatal = vi.spyOn(container.logger, "fatal").mockImplementation(() => {});

    const response = await fetch(`${baseUrl}${path}`);

    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("directory down");
    expect(fatal).toHaveBeenCalled();
    expect(toJSON).not.toHaveBeenCalled();
    expect(fetchDeployed).not.toHaveBeenCalled();
  });

  test("GIVEN a method other than GET THEN it answers 405", async () => {
    const baseUrl = await start();

    for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
      const response = await fetch(`${baseUrl}${path}`, { method, ...bearer() });
      expect(response.status, method).toBe(405);
    }
  });
});

describe("deployed view", () => {
  test("GIVEN a valid token THEN it returns what Discord has and when it was read", async () => {
    const baseUrl = await start();

    const response = await fetch(`${baseUrl}/commands/deployed`, bearer());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(remote);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(new Date(response.headers.get("x-fetched-at")!).toISOString()).toBe(
      response.headers.get("x-fetched-at"),
    );
    // Global commands only.
    expect(fetchDeployed).toHaveBeenCalledExactlyOnceWith();
    expect(toJSON).not.toHaveBeenCalled();
  });

  test("GIVEN two requests within the ttl THEN Discord is read once and the read time is kept", async () => {
    const baseUrl = await start({ auth: token, deployedCacheTtl: 60_000 });

    const first = await fetch(`${baseUrl}/commands/deployed`, bearer());
    const second = await fetch(`${baseUrl}/commands/deployed`, bearer());

    expect(fetchDeployed).toHaveBeenCalledOnce();
    expect(second.headers.get("x-fetched-at")).toBe(first.headers.get("x-fetched-at"));
  });

  test("GIVEN a ttl of 0 THEN every request reads Discord", async () => {
    const baseUrl = await start({ auth: token, deployedCacheTtl: 0 });

    await fetch(`${baseUrl}/commands/deployed`, bearer());
    await fetch(`${baseUrl}/commands/deployed`, bearer());

    expect(fetchDeployed).toHaveBeenCalledTimes(2);
  });

  test("GIVEN concurrent requests THEN they share one read", async () => {
    const baseUrl = await start({ auth: token, deployedCacheTtl: 0 });
    let resolve!: (value: never) => void;
    fetchDeployed.mockReturnValue(new Promise((done) => (resolve = done)) as never);

    const responses = Promise.all(
      Array.from({ length: 5 }, () => fetch(`${baseUrl}/commands/deployed`, bearer())),
    );
    await vi.waitFor(() => expect(fetchDeployed).toHaveBeenCalled());
    // Let every request reach the route before the read settles.
    await new Promise((done) => setTimeout(done, 50));
    resolve(remote as never);

    for (const response of await responses) expect(response.status).toBe(200);
    expect(fetchDeployed).toHaveBeenCalledOnce();
  });

  test("GIVEN a REST failure THEN it answers 502 without its details and does not cache it", async () => {
    const baseUrl = await start();
    const error = vi.spyOn(container.logger, "error").mockImplementation(() => {});
    fetchDeployed.mockRejectedValueOnce(
      Object.assign(new Error("401: Unauthorized for Bot bot-token"), { status: 401 }),
    );

    const failed = await fetch(`${baseUrl}/commands/deployed`, bearer());

    expect(failed.status).toBe(502);
    const body = await failed.text();
    expect(body).not.toContain("bot-token");
    expect(JSON.parse(body)).toEqual({
      error: "Failed to read the deployed commands from Discord",
    });
    expect(failed.headers.get("x-fetched-at")).toBeNull();
    expect(error).toHaveBeenCalled();

    const retried = await fetch(`${baseUrl}/commands/deployed`, bearer());
    expect(retried.status).toBe(200);
    expect(fetchDeployed).toHaveBeenCalledTimes(2);
  });

  test("GIVEN a rate limit THEN it answers 429 with Retry-After", async () => {
    const baseUrl = await start();
    vi.spyOn(container.logger, "error").mockImplementation(() => {});

    fetchDeployed.mockRejectedValueOnce(
      Object.assign(new Error("rate limited"), {
        name: "RateLimitError[/applications/:id/commands]",
        retryAfter: 2500,
      }),
    );
    const limited = await fetch(`${baseUrl}/commands/deployed`, bearer());
    expect(limited.status).toBe(429);
    expect(limited.headers.get("retry-after")).toBe("3");

    fetchDeployed.mockRejectedValueOnce(
      Object.assign(new Error("429"), { status: 429, rawError: { retry_after: 0.2 } }),
    );
    const raw = await fetch(`${baseUrl}/commands/deployed`, bearer());
    expect(raw.status).toBe(429);
    expect(raw.headers.get("retry-after")).toBe("1");
  });
});
