import { container } from "@wolfstar/http-framework";
import type { Route } from "@wolfstar/plugin-api";
import { DiscordApiError } from "../lib/discord.js";
import { LinkedRolesError } from "../lib/LinkedRoles.js";

/**
 * Answers a failed call. Only the status and codes are logged and none of the details reach the client; an error that
 * is not one of the plugin's is rethrown for the server's own error event.
 */
export function respondWithError(response: Route.Response, error: unknown): void {
  if (error instanceof LinkedRolesError) {
    container.logger.warn(
      `[plugin-linked-roles] Callback refused: ${error.code}${error.reason ? ` (${error.reason})` : ""}`,
    );
    // A checker is the bot's own code: its message helps to debug it and holds no token of this plugin.
    if (error.cause instanceof Error) {
      container.logger.warn(`[plugin-linked-roles] Checker error: ${error.cause.message}`);
    }
    if (error.status >= 500) response.error(error.status, "Could not update the linked role");
    else response.error(error.status, "The verification could not be completed");
    return;
  }

  if (error instanceof DiscordApiError) {
    container.logger.warn(`[plugin-linked-roles] ${error.message}`);
    response.error(502, "Discord refused the request");
    return;
  }

  throw error;
}
