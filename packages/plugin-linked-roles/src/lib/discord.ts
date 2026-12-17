import type { MetadataDefinition } from "./types.js";

const API = "https://discord.com/api/v10";

/**
 * A failed call to the Discord API. It carries the HTTP status and the Discord error code, never the request or the
 * response body, so it is safe to log.
 */
export class DiscordApiError extends Error {
  public override readonly name = "DiscordApiError";

  public constructor(
    public readonly operation: string,
    public readonly status: number,
    public readonly discordCode: number | null,
  ) {
    super(
      `Discord request "${operation}" failed with status ${status}${discordCode === null ? "" : ` (code ${discordCode})`}`,
    );
  }
}

async function request<T>(operation: string, url: string, init: RequestInit): Promise<T | null> {
  const response = await fetch(url, init);
  if (!response.ok) {
    let discordCode: number | null = null;
    try {
      const body = (await response.json()) as { code?: unknown };
      if (typeof body.code === "number") discordCode = body.code;
    } catch {
      // The body is not JSON: only the status is reported.
    }

    throw new DiscordApiError(operation, response.status, discordCode);
  }

  // The `PUT`s answer with the stored object, which no caller needs.
  if (response.headers.get("content-type")?.includes("application/json") !== true) return null;
  return (await response.json()) as T;
}

export interface ExchangeCodeOptions {
  clientId: string;
  clientSecret: string;
  code: string;
  redirectUri: string;
}

/**
 * Trades the `code` of the callback for an access token. The refresh token of the response is dropped.
 */
export async function exchangeCode(options: ExchangeCodeOptions): Promise<string> {
  const body = new URLSearchParams({
    client_id: options.clientId,
    client_secret: options.clientSecret,
    grant_type: "authorization_code",
    code: options.code,
    redirect_uri: options.redirectUri,
  });

  const data = await request<{ access_token?: unknown }>("token exchange", `${API}/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  if (typeof data?.access_token !== "string") {
    throw new DiscordApiError("token exchange", 200, null);
  }

  return data.access_token;
}

export interface DiscordUser {
  id: string;
  username: string;
}

/**
 * Resolves the user an access token belongs to. Needs the `identify` scope.
 */
export async function getCurrentUser(accessToken: string): Promise<DiscordUser> {
  const data = await request<{ user?: { id?: unknown; username?: unknown } }>(
    "current authorization",
    `${API}/oauth2/@me`,
    { headers: { Authorization: `Bearer ${accessToken}` } },
  );

  const user = data?.user;
  if (typeof user?.id !== "string" || typeof user.username !== "string") {
    throw new DiscordApiError("current authorization", 200, null);
  }

  return { id: user.id, username: user.username };
}

export interface RoleConnection {
  platform_name: string;
  platform_username?: string;
  metadata: Record<string, string | number | boolean>;
}

/**
 * Pushes the metadata of a user, on behalf of that user. Needs the `role_connections.write` scope.
 */
export async function putRoleConnection(
  applicationId: string,
  accessToken: string,
  connection: RoleConnection,
): Promise<void> {
  await request(
    "role connection update",
    `${API}/users/@me/applications/${applicationId}/role-connection`,
    {
      method: "PUT",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(connection),
    },
  );
}

/**
 * Replaces the metadata fields of the application, using the bot token.
 */
export async function putMetadataSchema(
  applicationId: string,
  botToken: string,
  definitions: readonly MetadataDefinition[],
): Promise<void> {
  await request(
    "metadata schema update",
    `${API}/applications/${applicationId}/role-connections/metadata`,
    {
      method: "PUT",
      headers: { Authorization: `Bot ${botToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(definitions),
    },
  );
}
