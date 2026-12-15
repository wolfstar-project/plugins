import { defineModule } from "@wolfstar/kit";
import type { CommandDataPluginOptions } from "./lib/types.js";

/**
 * The Stars module: listing `@wolfstar/plugin-command-data/module` in `modules` in `stars.config` registers the
 * plugin with the options written under its `commandData` key. List it after `@wolfstar/plugin-api/module`.
 *
 * @remarks
 * The `[specifier, options]` tuple of `modules` still works: its options are merged over the `commandData` key, so
 * they win.
 *
 * The options are written into the built entry, so they have to be JSON-serialisable: `auth` can be a token or `false`
 * here, but not a function, and a token written in `stars.config` ends up in the build output. Prefer the
 * `commandData()` factory with `process.env` for the token, or a function.
 *
 * @example
 * ```ts
 * // stars.config.ts
 * export default defineConfig({
 *   modules: ['@wolfstar/plugin-api/module', '@wolfstar/plugin-command-data/module'],
 *   // Written into the build output: only for a token that is safe there, otherwise use `commandData()`.
 *   commandData: { auth: 'a-long-random-token' }
 * });
 * ```
 */
export default defineModule<CommandDataPluginOptions>({
  meta: {
    name: "@wolfstar/plugin-command-data",
    configKey: "commandData",
    compatibility: { framework: ">=6.4.0" },
  },
  setup(options, ctx) {
    ctx.addPlugin({ from: "@wolfstar/plugin-command-data/plugin", options });
  },
});

declare module "@wolfstar/schema" {
  interface StarsConfig {
    commandData?: CommandDataPluginOptions;
  }
}
