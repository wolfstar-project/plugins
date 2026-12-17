export type * from "./lib/types.js";

export { resolveAuth, type AuthResult, type Authorizer } from "./lib/auth.js";
export { DeployedCommandsCache, type DeployedCommands } from "./lib/DeployedCommandsCache.js";
export { default as commandData } from "./plugin.js";

/**
 * The `@wolfstar/plugin-command-data` version, replaced with the `package.json` version at build time by
 * `@redstardev/unplugin-version-injector`.
 */
export const version: string = "[VI]{{inject}}[/VI]";
