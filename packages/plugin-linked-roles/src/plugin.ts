import { container, definePlugin, type StarsPlugin } from "@wolfstar/http-framework";
import { LinkedRoles } from "./lib/LinkedRoles.js";
import type { LooseMetadataChecker, MetadataCheckers, MetadataDefinition } from "./lib/types.js";
import { LinkedRolesCallbackRoute } from "./routes/callback.js";
import { LinkedRolesDeployRoute } from "./routes/deploy.js";
import { LinkedRolesVerifyRoute } from "./routes/verify.js";

const DEFAULT_STATE_TTL = 10 * 60 * 1000;
const MIN_STATE_SECRET_LENGTH = 32;

export interface LinkedRolesSettings {
  /**
   * The public URL the API server is reachable at, including the `prefix` of `@wolfstar/plugin-api`. The routes live
   * below it, and it is the base of the redirect URI.
   *
   * @default process.env.LINKED_ROLES_BASE_URL
   */
  baseUrl?: string;
  /**
   * The OAuth2 client secret of the application.
   *
   * @default process.env.DISCORD_CLIENT_SECRET
   */
  clientSecret?: string;
  /**
   * The key the OAuth2 `state` is signed with, at least 32 characters. Keep it the same on every process serving the
   * routes.
   *
   * @default process.env.LINKED_ROLES_STATE_SECRET
   */
  stateSecret?: string;
  /**
   * How long a started verification may take, in milliseconds.
   *
   * @default 600000 // (10 minutes)
   */
  stateTtl?: number;
  /**
   * At least 32 characters. Registers `POST /linked-roles/deploy`, which publishes the metadata fields for a caller sending this secret as a
   * bearer token. Without it there is no such route; `container.linkedRoles.deploy()` is always available.
   *
   * @default process.env.LINKED_ROLES_DEPLOY_SECRET
   */
  deploySecret?: string;
  /**
   * The ID of the application.
   *
   * @default the ID of the client
   */
  applicationId?: string;
  /**
   * The bot token used to publish the metadata fields.
   *
   * @default ClientOptions.discordToken ?? process.env.DISCORD_TOKEN
   */
  botToken?: string;
  /**
   * The name of the connection, shown on the profile of the user.
   *
   * @default "Linked Roles"
   */
  platformName?: string;
}

/**
 * The options as the plugin reads them. The keys of `checkers` are only known at runtime here: {@link linkedRoles}
 * types them against the metadata.
 */
export interface LinkedRolesPluginOptions extends LinkedRolesSettings {
  metadata: readonly MetadataDefinition[];
  checkers?: Readonly<Record<string, LooseMetadataChecker>>;
}

/**
 * The options of {@link linkedRoles}, where every key of the metadata needs a checker returning the right type.
 */
export interface LinkedRolesOptions<
  M extends readonly MetadataDefinition[],
> extends LinkedRolesSettings {
  metadata: M;
  checkers: MetadataCheckers<M>;
}

function required(name: string, value: string | undefined, env: string): string {
  if (!value) {
    throw new TypeError(
      `No linked roles ${name} was given: set \`${name}\` in the options or the ${env} environment variable`,
    );
  }

  return value;
}

/**
 * The linked roles plugin: installs a {@link LinkedRoles} on `container.linkedRoles` and registers its routes in the
 * `routes` store of `@wolfstar/plugin-api`, which has to be registered too.
 *
 * @param pluginOptions The options. `ClientOptions.linkedRoles` is merged over them, which is where the `checkers` go
 * when the plugin is listed in `stars.config`, as functions cannot be written there.
 */
const plugin = definePlugin((pluginOptions: LinkedRolesPluginOptions) => ({
  name: "@wolfstar/plugin-linked-roles",

  postInitialization(client, clientOptions) {
    const options = {
      ...pluginOptions,
      ...clientOptions.linkedRoles,
      checkers: { ...pluginOptions.checkers, ...clientOptions.linkedRoles?.checkers },
    };

    const stateSecret = required(
      "stateSecret",
      options.stateSecret ?? process.env.LINKED_ROLES_STATE_SECRET,
      "LINKED_ROLES_STATE_SECRET",
    );
    if (stateSecret.length < MIN_STATE_SECRET_LENGTH) {
      throw new TypeError(
        `The linked roles stateSecret must be at least ${MIN_STATE_SECRET_LENGTH} characters long`,
      );
    }

    const deploySecret = options.deploySecret ?? process.env.LINKED_ROLES_DEPLOY_SECRET;
    if (deploySecret && deploySecret.length < MIN_STATE_SECRET_LENGTH) {
      throw new TypeError(
        `The linked roles deploySecret must be at least ${MIN_STATE_SECRET_LENGTH} characters long`,
      );
    }

    container.linkedRoles = new LinkedRoles({
      baseUrl: required(
        "baseUrl",
        options.baseUrl ?? process.env.LINKED_ROLES_BASE_URL,
        "LINKED_ROLES_BASE_URL",
      ),
      clientSecret: required(
        "clientSecret",
        options.clientSecret ?? process.env.DISCORD_CLIENT_SECRET,
        "DISCORD_CLIENT_SECRET",
      ),
      stateSecret,
      stateTtl: options.stateTtl ?? DEFAULT_STATE_TTL,
      metadata: options.metadata ?? [],
      checkers: options.checkers,
      platformName: options.platformName ?? "Linked Roles",
      deploySecret,
      applicationId: () => options.applicationId ?? client.id,
      botToken: () => options.botToken ?? clientOptions.discordToken ?? process.env.DISCORD_TOKEN,
    });
  },

  // The route store and the server of `@wolfstar/plugin-api` exist once `postInitialization` has run, whatever the
  // order the plugins were registered in.
  async preLoad() {
    if (!container.stores.has("routes")) {
      throw new Error(
        "@wolfstar/plugin-linked-roles needs @wolfstar/plugin-api: register it too, it provides the routes store",
      );
    }

    const routes = container.stores.get("routes");
    await routes.loadPiece({ name: "linked-roles-verify", piece: LinkedRolesVerifyRoute });
    await routes.loadPiece({ name: "linked-roles-callback", piece: LinkedRolesCallbackRoute });
    if (container.linkedRoles.deploySecret) {
      await routes.loadPiece({ name: "linked-roles-deploy", piece: LinkedRolesDeployRoute });
    }
  },
}));

export default plugin;

/**
 * The typed way to register the plugin: a key of `metadata` without a checker, or a checker returning the wrong type,
 * does not compile.
 *
 * @example
 * ```ts
 * import { defineMetadata, linkedRoles, MetadataType } from '@wolfstar/plugin-linked-roles';
 *
 * const client = new Client({
 *   plugins: [
 *     apiPlugin({ prefix: '/api' }),
 *     linkedRoles({
 *       baseUrl: 'https://bot.example.com/api',
 *       metadata: defineMetadata([
 *         { key: 'level', name: 'Level', description: 'Level at least', type: MetadataType.IntegerGreaterThanOrEqual }
 *       ]),
 *       checkers: { level: async (userId) => fetchLevel(userId) }
 *     })
 *   ]
 * });
 * ```
 */
export function linkedRoles<const M extends readonly MetadataDefinition[]>(
  options: LinkedRolesOptions<M>,
): StarsPlugin {
  return plugin(options as unknown as LinkedRolesPluginOptions);
}

declare module "@sapphire/pieces" {
  interface Container {
    /**
     * The {@link LinkedRoles}, installed by the plugin's `postInitialization` hook.
     */
    linkedRoles: LinkedRoles;
  }
}

declare module "@wolfstar/http-framework" {
  interface ClientOptions {
    /**
     * The linked roles options, merged over the ones given to the plugin.
     */
    linkedRoles?: Partial<LinkedRolesPluginOptions>;
  }
}
