import { defineModule } from "@wolfstar/kit";
import type { LinkedRolesPluginOptions } from "./plugin.js";

/**
 * The Stars module: listing the package in `modules` in `stars.config` registers the runtime plugin with the options
 * written under its `linkedRoles` key. `@wolfstar/plugin-api` has to be listed too, as it serves the routes.
 *
 * @remarks
 * The `[specifier, options]` tuple of `modules` still works: its options are merged over the `linkedRoles` key, so
 * they win.
 *
 * The options are written into the built entry, so they have to be JSON-serialisable and must not hold secrets: leave
 * `clientSecret`, `stateSecret` and `deploySecret` to `DISCORD_CLIENT_SECRET`, `LINKED_ROLES_STATE_SECRET` and
 * `LINKED_ROLES_DEPLOY_SECRET`. Functions cannot be written either, so give the `checkers` through
 * `ClientOptions.linkedRoles`, typed with `defineCheckers`.
 *
 * @example
 * ```ts
 * // stars.config.ts
 * export default defineConfig({
 *   modules: ['@wolfstar/plugin-api/module', '@wolfstar/plugin-linked-roles'],
 *   api: { prefix: '/api' },
 *   linkedRoles: {
 *     baseUrl: 'https://bot.example.com/api',
 *     metadata: [{ key: 'premium', name: 'Premium', description: 'Is premium', type: 7 }]
 *   }
 * });
 * ```
 */
export const linkedRolesModule = defineModule<LinkedRolesPluginOptions>({
  meta: {
    name: "@wolfstar/plugin-linked-roles",
    configKey: "linkedRoles",
    compatibility: { framework: ">=6.1.0" },
  },
  setup(options, ctx) {
    ctx.addPlugin({ from: "@wolfstar/plugin-linked-roles/plugin", options });
    ctx.addImports("@wolfstar/plugin-linked-roles");
  },
});

declare module "@wolfstar/schema" {
  interface StarsConfig {
    linkedRoles?: Partial<LinkedRolesPluginOptions>;
  }
}
