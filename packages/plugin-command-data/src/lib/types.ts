import type { ApiRequest } from "@wolfstar/plugin-api";

/**
 * Decides whether a request may read the command data. Return `false` to answer with a 403.
 *
 * A function that throws or rejects fails closed: the request gets a 500 and no data.
 */
export type CommandDataAuthorize = (request: ApiRequest) => boolean | Promise<boolean>;

/**
 * How requests are authenticated:
 *
 * - a `string` is a static bearer token: requests must send `Authorization: Bearer <token>`;
 * - a function decides per request;
 * - `false` disables authentication. Only do this when something in front of the server already authenticates.
 */
export type CommandDataAuth = string | CommandDataAuthorize | false;

export interface CommandDataPluginOptions {
  /**
   * How requests are authenticated. Required: the plugin throws at setup when it is missing, so the data is never
   * exposed by accident. An explicit `false` is the only way to disable authentication, and logs a warning.
   */
  auth?: CommandDataAuth;

  /**
   * The path the routes are mounted on, under the `plugin-api` server's own `prefix`. The local payloads are served
   * on it, and the deployed commands on `<route>/deployed`.
   * @default '/commands'
   */
  route?: string;

  /**
   * How long, in milliseconds, the deployed commands read from Discord are reused before the next request fetches
   * them again. `0` fetches on every request.
   * @default 30000
   */
  deployedCacheTtl?: number;
}
