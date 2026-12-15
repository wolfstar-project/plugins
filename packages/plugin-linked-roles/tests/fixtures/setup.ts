import { container, VirtualPath } from "@sapphire/pieces";
import { ApiRequest, ApiResponse } from "@wolfstar/plugin-api";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { vi } from "vitest";
import {
  defineMetadata,
  LinkedRoles,
  LinkedRolesCallbackRoute,
  LinkedRolesDeployRoute,
  LinkedRolesVerifyRoute,
  MetadataType,
  type LooseMetadataChecker,
} from "../../src/index.js";

// `fetch` is stubbed for Discord; the harness is reached through the original one.
const realFetch = globalThis.fetch;

export const secrets = {
  clientSecret: "client-secret-value",
  stateSecret: "s".repeat(40),
  deploySecret: "d".repeat(40),
  botToken: "bot-token-value",
};

export const metadata = defineMetadata([
  {
    key: "level",
    name: "Level",
    description: "Level at least",
    type: MetadataType.IntegerGreaterThanOrEqual,
  },
  { key: "premium", name: "Premium", description: "Is premium", type: MetadataType.BooleanEqual },
  {
    key: "since",
    name: "Since",
    description: "Member since",
    type: MetadataType.DatetimeLessThanOrEqual,
  },
]);

export const defaultCheckers: Record<string, LooseMetadataChecker> = {
  level: () => 12,
  premium: () => true,
  since: () => "2020-01-01T00:00:00.000Z",
};

export function createLinkedRoles(
  overrides: {
    checkers?: Record<string, LooseMetadataChecker>;
    deploySecret?: string;
    platformName?: string;
  } = {},
) {
  return new LinkedRoles({
    baseUrl: "https://bot.example.com/api/",
    clientSecret: secrets.clientSecret,
    stateSecret: secrets.stateSecret,
    stateTtl: 10 * 60 * 1000,
    metadata,
    checkers: overrides.checkers ?? defaultCheckers,
    platformName: overrides.platformName ?? "Linked Roles",
    deploySecret: overrides.deploySecret,
    applicationId: () => "123456789012345678",
    botToken: () => secrets.botToken,
  });
}

export interface DiscordCall {
  method: string;
  pathname: string;
  headers: Record<string, string>;
  body: string;
}

/**
 * Replaces `fetch` with a Discord that answers each call by `routes`, keyed `METHOD pathname`, and records every call.
 */
export function mockDiscord(routes: Record<string, () => Response> = {}) {
  const calls: DiscordCall[] = [];
  const fallbacks: Record<string, () => Response> = {
    "POST /api/v10/oauth2/token": () =>
      Response.json({ access_token: "user-access-token", refresh_token: "user-refresh-token" }),
    "GET /api/v10/oauth2/@me": () => Response.json({ user: { id: "42", username: "someone" } }),
    "PUT /api/v10/users/@me/applications/123456789012345678/role-connection": () =>
      Response.json({}),
    "PUT /api/v10/applications/123456789012345678/role-connections/metadata": () =>
      Response.json([]),
  };

  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string | URL, init: RequestInit = {}) => {
      const url = new URL(String(input));
      const method = init.method ?? "GET";
      calls.push({
        method,
        pathname: url.pathname,
        headers: { ...(init.headers as Record<string, string>) },
        body: init.body === undefined ? "" : String(init.body),
      });

      const respond = routes[`${method} ${url.pathname}`] ?? fallbacks[`${method} ${url.pathname}`];
      return respond ? respond() : new Response("{}", { status: 404 });
    }),
  );

  return calls;
}

/**
 * Captures what the plugin logs, for the assertions that no secret is among it.
 */
export function captureLogger(): string[] {
  const output: string[] = [];
  const write = (...values: unknown[]) => output.push(values.map(String).join(" "));
  (container as unknown as { logger: unknown }).logger = {
    has: () => true,
    trace: write,
    debug: write,
    info: write,
    warn: write,
    error: write,
    fatal: write,
  };
  return output;
}

export interface Harness {
  baseUrl: string;
  close(): Promise<void>;
}

function route<T extends new (context: any) => { run(...args: any[]): unknown }>(Route: T) {
  return new Route({
    name: Route.name,
    path: VirtualPath,
    root: VirtualPath,
    store: null as never,
  });
}

/**
 * Serves the three routes with `node:http`, answering as the `plugin-api` server would.
 */
export async function startHarness(linkedRoles: LinkedRoles): Promise<Harness> {
  (container as unknown as { server: unknown }).server = { options: {} };
  (container as unknown as { linkedRoles: LinkedRoles }).linkedRoles = linkedRoles;

  const routes = new Map<string, ReturnType<typeof route>>([
    ["GET /linked-roles/verify-user", route(LinkedRolesVerifyRoute)],
    ["GET /linked-roles/callback", route(LinkedRolesCallbackRoute)],
    ["POST /linked-roles/deploy", route(LinkedRolesDeployRoute)],
  ]);

  const server = createServer(
    { IncomingMessage: ApiRequest, ServerResponse: ApiResponse },
    (request, response) => {
      const apiRequest = request as ApiRequest;
      const url = new URL(request.url!, "http://localhost");
      apiRequest.query = Object.fromEntries(url.searchParams);

      const handler = routes.get(`${request.method} ${url.pathname}`);
      if (!handler) {
        response.statusCode = 404;
        response.end();
        return;
      }

      Promise.resolve()
        .then(() => handler.run(apiRequest, response as ApiResponse))
        .catch(() => {
          response.statusCode = 500;
          response.end();
        });
    },
  );

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;

  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.closeAllConnections();
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}

export function fetchHarness(url: string, init?: RequestInit) {
  return realFetch(url, { redirect: "manual", ...init });
}

/**
 * Starts a verification and returns what the browser would hold: the `state` and the cookie to send back.
 */
export async function beginFlow(harness: Harness) {
  const response = await fetchHarness(`${harness.baseUrl}/linked-roles/verify-user`);
  const location = new URL(response.headers.get("location")!);
  const state = location.searchParams.get("state")!;
  const setCookie = response.headers.get("set-cookie")!;

  return { response, location, state, setCookie, cookie: setCookie.split(";")[0]! };
}
