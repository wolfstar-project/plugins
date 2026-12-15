import { container, definePlugin } from "@wolfstar/http-framework";
import { resolveAuth } from "./lib/auth.js";
import { DeployedCommandsCache } from "./lib/DeployedCommandsCache.js";
import { createCommandDataRoutes } from "./lib/routes.js";
import type { CommandDataPluginOptions } from "./lib/types.js";

const DefaultRoute = "/commands";
const DefaultDeployedCacheTtl = 30_000;

/**
 * The command data plugin: mounts two read-only routes on the `@wolfstar/plugin-api` server, `GET /commands` with the
 * local registration payloads and `GET /commands/deployed` with the global commands Discord currently has.
 *
 * @remarks
 * It has to come after the API plugin in `plugins`, which creates the server and the route store it loads into.
 *
 * @param pluginOptions The options. `auth` is required.
 * @throws {TypeError} When `auth` is missing, so the data is never exposed by accident.
 *
 * @example
 * ```ts
 * import apiPlugin from '@wolfstar/plugin-api/plugin';
 * import { commandData } from '@wolfstar/plugin-command-data';
 *
 * const client = new Client({
 *   plugins: [apiPlugin(), commandData({ auth: process.env.COMMAND_DATA_TOKEN })]
 * });
 * ```
 */
export default definePlugin((pluginOptions: CommandDataPluginOptions = {}) => {
  const authorize = resolveAuth(pluginOptions.auth);
  const route = `/${(pluginOptions.route ?? DefaultRoute).replaceAll(/^\/+|\/+$/g, "")}`;
  const ttl = pluginOptions.deployedCacheTtl ?? DefaultDeployedCacheTtl;

  if (!Number.isFinite(ttl) || ttl < 0) {
    throw new TypeError("`deployedCacheTtl` must be a non-negative number of milliseconds");
  }

  return {
    name: "@wolfstar/plugin-command-data",

    postInitialization() {
      if (!container.stores.has("routes")) {
        throw new Error(
          "`@wolfstar/plugin-command-data` needs the route store of `@wolfstar/plugin-api`: list the API plugin " +
            "before it in `plugins`",
        );
      }

      if (authorize === null) {
        container.logger.warn(
          "[plugin-command-data] `auth` is disabled: anyone who can reach the server can read the command data",
        );
      }

      const deployed = new DeployedCommandsCache(ttl, () =>
        container.applicationCommandRegistry.fetchDeployed(),
      );

      for (const { name, piece } of createCommandDataRoutes({ route, authorize, deployed })) {
        container.stores
          .loadPiece({ store: "routes", name, piece })
          .catch((error: unknown) =>
            container.logger.error(`[plugin-command-data] Failed to load route ${name}:`, error),
          );
      }
    },
  };
});
