import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { StateSigner, type LinkedRoles } from "../src/index.js";
import {
  beginFlow,
  captureLogger,
  createLinkedRoles,
  fetchHarness,
  metadata,
  mockDiscord,
  secrets,
  startHarness,
  type Harness,
} from "./fixtures/setup.js";

let harness: Harness;
let logs: string[];

async function start(linkedRoles: LinkedRoles = createLinkedRoles()) {
  harness = await startHarness(linkedRoles);
}

function callback(query: Record<string, string>, cookie?: string): ReturnType<typeof fetchHarness> {
  const search = new URLSearchParams(query).toString();
  return fetchHarness(`${harness.baseUrl}/linked-roles/callback?${search}`, {
    headers: cookie ? { cookie } : {},
  });
}

beforeEach(() => {
  logs = captureLogger();
});

afterEach(async () => {
  await harness?.close();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("verify route", () => {
  test("GIVEN a visit THEN it redirects to Discord with the scopes, the redirect URI and a state cookie", async () => {
    mockDiscord();
    await start();

    const { response, location, state, setCookie } = await beginFlow(harness);

    expect(response.status).toBe(302);
    expect(location.origin + location.pathname).toBe("https://discord.com/oauth2/authorize");
    expect(location.searchParams.get("client_id")).toBe("123456789012345678");
    expect(location.searchParams.get("redirect_uri")).toBe(
      "https://bot.example.com/api/linked-roles/callback",
    );
    expect(location.searchParams.get("scope")).toBe("identify role_connections.write");
    expect(location.searchParams.get("response_type")).toBe("code");
    expect(setCookie).toContain(`linked_roles_state=${state}`);
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Lax");
    expect(setCookie).toContain("Secure");
    expect(setCookie).toContain("Max-Age=600");
  });

  test("GIVEN two visits THEN the states differ", async () => {
    await start();

    const first = await beginFlow(harness);
    const second = await beginFlow(harness);

    expect(first.state).not.toBe(second.state);
  });
});

describe("callback route", () => {
  test("GIVEN a valid callback THEN the user's role connection is updated with their token", async () => {
    const calls = mockDiscord();
    await start();
    const { state, cookie } = await beginFlow(harness);

    const response = await callback({ code: "oauth-code", state }, cookie);

    expect(response.status).toBe(200);
    expect(calls.map(({ method, pathname }) => `${method} ${pathname}`)).toEqual([
      "POST /api/v10/oauth2/token",
      "GET /api/v10/oauth2/@me",
      "PUT /api/v10/users/@me/applications/123456789012345678/role-connection",
    ]);

    const [exchange, me, put] = calls;
    const form = new URLSearchParams(exchange!.body);
    expect(Object.fromEntries(form)).toEqual({
      client_id: "123456789012345678",
      client_secret: secrets.clientSecret,
      grant_type: "authorization_code",
      code: "oauth-code",
      redirect_uri: "https://bot.example.com/api/linked-roles/callback",
    });
    expect(me!.headers.Authorization).toBe("Bearer user-access-token");
    expect(put!.headers.Authorization).toBe("Bearer user-access-token");
    expect(JSON.parse(put!.body)).toEqual({
      platform_name: "Linked Roles",
      platform_username: "someone",
      metadata: { level: 12, premium: true, since: "2020-01-01T00:00:00.000Z" },
    });
  });

  test("GIVEN a callback THEN the state cookie is cleared whatever the outcome", async () => {
    mockDiscord();
    await start();
    const { state, cookie } = await beginFlow(harness);

    const response = await callback({ code: "oauth-code", state }, cookie);

    expect(response.headers.get("set-cookie")).toContain("linked_roles_state=; Max-Age=0");
  });

  describe("GIVEN a state that is not valid THEN nothing is sent to Discord", () => {
    test("missing state", async () => {
      const calls = mockDiscord();
      await start();
      const { cookie } = await beginFlow(harness);

      expect((await callback({ code: "oauth-code" }, cookie)).status).toBe(400);
      expect(calls).toHaveLength(0);
    });

    test("missing cookie", async () => {
      const calls = mockDiscord();
      await start();
      const { state } = await beginFlow(harness);

      expect((await callback({ code: "oauth-code", state })).status).toBe(403);
      expect(calls).toHaveLength(0);
    });

    test("tampered state", async () => {
      const calls = mockDiscord();
      await start();
      const { state } = await beginFlow(harness);
      const tampered = `${state.slice(0, -2)}xx`;

      const response = await callback(
        { code: "oauth-code", state: tampered },
        `linked_roles_state=${tampered}`,
      );

      expect(response.status).toBe(403);
      expect(calls).toHaveLength(0);
    });

    test("a state signed with another key", async () => {
      const calls = mockDiscord();
      await start();
      const state = new StateSigner("x".repeat(40), 600_000).create();

      const response = await callback({ code: "oauth-code", state }, `linked_roles_state=${state}`);

      expect(response.status).toBe(403);
      expect(calls).toHaveLength(0);
    });

    test("cookie of another browser", async () => {
      const calls = mockDiscord();
      await start();
      const first = await beginFlow(harness);
      const second = await beginFlow(harness);

      const response = await callback({ code: "oauth-code", state: first.state }, second.cookie);

      expect(response.status).toBe(403);
      expect(calls).toHaveLength(0);
    });

    test("expired state", async () => {
      const calls = mockDiscord();
      await start();
      vi.useFakeTimers({ toFake: ["Date"] });
      const { state, cookie } = await beginFlow(harness);

      vi.setSystemTime(Date.now() + 10 * 60 * 1000 + 1);
      const response = await callback({ code: "oauth-code", state }, cookie);

      expect(response.status).toBe(403);
      expect(calls).toHaveLength(0);
    });

    test("replayed state", async () => {
      const calls = mockDiscord();
      await start();
      const { state, cookie } = await beginFlow(harness);

      expect((await callback({ code: "oauth-code", state }, cookie)).status).toBe(200);
      const callsAfterFirst = calls.length;

      expect((await callback({ code: "oauth-code", state }, cookie)).status).toBe(403);
      expect(calls).toHaveLength(callsAfterFirst);
    });
  });

  test("GIVEN a missing or empty code THEN it answers 400 and sends nothing to Discord", async () => {
    const calls = mockDiscord();
    await start();
    const { state, cookie } = await beginFlow(harness);

    expect((await callback({ state }, cookie)).status).toBe(400);
    expect((await callback({ code: "", state }, cookie)).status).toBe(400);
    expect(calls).toHaveLength(0);
  });

  test("GIVEN Discord refusing the code THEN it answers 502 without touching the role connection", async () => {
    const calls = mockDiscord({
      "POST /api/v10/oauth2/token": () =>
        Response.json({ error: "invalid_grant", code: 0 }, { status: 400 }),
    });
    await start();
    const { state, cookie } = await beginFlow(harness);

    const response = await callback({ code: "bad-code", state }, cookie);

    expect(response.status).toBe(502);
    expect(calls.map(({ pathname }) => pathname)).toEqual(["/api/v10/oauth2/token"]);
  });

  test("GIVEN Discord refusing the role connection THEN it answers 502", async () => {
    mockDiscord({
      "PUT /api/v10/users/@me/applications/123456789012345678/role-connection": () =>
        Response.json({ code: 50035 }, { status: 400 }),
    });
    await start();
    const { state, cookie } = await beginFlow(harness);

    expect((await callback({ code: "oauth-code", state }, cookie)).status).toBe(502);
  });

  test("GIVEN a checker returning a value of the wrong type THEN it answers 500 and nothing is pushed", async () => {
    const calls = mockDiscord();
    await start(
      createLinkedRoles({
        checkers: { level: () => 1.5, premium: () => true, since: () => "2020-01-01" },
      }),
    );
    const { state, cookie } = await beginFlow(harness);

    const response = await callback({ code: "oauth-code", state }, cookie);

    expect(response.status).toBe(500);
    expect(calls.some(({ method }) => method === "PUT")).toBe(false);
  });

  test.each([
    ["a boolean that is a number", { premium: () => 1 }],
    ["an integer that is a string", { level: () => "12" }],
    ["an unsafe integer", { level: () => Number.MAX_SAFE_INTEGER + 2 }],
    ["a datetime that is not a date", { since: () => "yesterday" }],
    ["a datetime that is not ISO 8601", { since: () => "Jan 1 2020" }],
  ])("GIVEN %s THEN the callback fails", async (_name, override) => {
    const calls = mockDiscord();
    await start(
      createLinkedRoles({
        checkers: {
          level: () => 12,
          premium: () => true,
          since: () => "2020-01-01",
          ...override,
        },
      }),
    );
    const { state, cookie } = await beginFlow(harness);

    expect((await callback({ code: "oauth-code", state }, cookie)).status).toBe(500);
    expect(calls.some(({ method }) => method === "PUT")).toBe(false);
  });

  test("GIVEN a checker that throws THEN it answers 500 and nothing is pushed", async () => {
    const calls = mockDiscord();
    await start(
      createLinkedRoles({
        checkers: {
          level: () => {
            throw new Error("database is down");
          },
          premium: () => true,
          since: () => "2020-01-01",
        },
      }),
    );
    const { state, cookie } = await beginFlow(harness);

    expect((await callback({ code: "oauth-code", state }, cookie)).status).toBe(500);
    expect(calls.some(({ method }) => method === "PUT")).toBe(false);
  });

  test("GIVEN a whole flow, failed or not, THEN no token, code or secret is logged", async () => {
    mockDiscord({
      "PUT /api/v10/users/@me/applications/123456789012345678/role-connection": () =>
        Response.json({ code: 50035 }, { status: 400 }),
    });
    await start();

    const { state, cookie } = await beginFlow(harness);
    await callback({ code: "oauth-code", state }, cookie);
    await callback({ code: "oauth-code", state: "forged" }, cookie);

    const output = logs.join("\n");
    expect(output).not.toBe("");
    for (const secret of [
      "oauth-code",
      "user-access-token",
      "user-refresh-token",
      secrets.clientSecret,
      secrets.stateSecret,
      secrets.botToken,
      state,
    ]) {
      expect(output).not.toContain(secret);
    }
  });
});

describe("deploy route", () => {
  test("GIVEN the secret as a bearer token THEN the metadata schema is published with the bot token", async () => {
    const calls = mockDiscord();
    await start(createLinkedRoles({ deploySecret: secrets.deploySecret }));

    const response = await fetchHarness(`${harness.baseUrl}/linked-roles/deploy`, {
      method: "POST",
      headers: { authorization: `Bearer ${secrets.deploySecret}` },
    });

    expect(response.status).toBe(204);
    expect(calls).toHaveLength(1);
    expect(calls[0]!.headers.Authorization).toBe(`Bot ${secrets.botToken}`);
    expect(JSON.parse(calls[0]!.body)).toEqual(metadata);
  });

  test.each([
    ["no authorization", undefined],
    ["another secret", "Bearer nope"],
    ["the secret without the scheme", secrets.deploySecret],
  ])("GIVEN %s THEN it answers 401 and publishes nothing", async (_name, authorization) => {
    const calls = mockDiscord();
    await start(createLinkedRoles({ deploySecret: secrets.deploySecret }));

    const response = await fetchHarness(`${harness.baseUrl}/linked-roles/deploy`, {
      method: "POST",
      headers: authorization ? { authorization } : {},
    });

    expect(response.status).toBe(401);
    expect(calls).toHaveLength(0);
  });
});

describe("platform name", () => {
  test("GIVEN a name over 50 characters THEN it is cut to Discord's limit", async () => {
    const calls = mockDiscord();
    await start(createLinkedRoles({ platformName: "p".repeat(80) }));
    const { state, cookie } = await beginFlow(harness);

    await callback({ code: "oauth-code", state }, cookie);

    expect(JSON.parse(calls.at(-1)!.body).platform_name.length).toBe(50);
  });
});
