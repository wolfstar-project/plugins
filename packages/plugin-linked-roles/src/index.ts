export * from "./lib/discord.js";
export * from "./lib/LinkedRoles.js";
export * from "./lib/state.js";
export * from "./lib/types.js";
export * from "./routes/callback.js";
export * from "./routes/deploy.js";
export * from "./routes/verify.js";

export { linkedRoles } from "./plugin.js";
export type {
  LinkedRolesOptions,
  LinkedRolesPluginOptions,
  LinkedRolesSettings,
} from "./plugin.js";
export { linkedRolesModule, linkedRolesModule as default } from "./module.js";

/**
 * The `@wolfstar/plugin-linked-roles` version, replaced with the `package.json` version at build time by
 * `@redstardev/unplugin-version-injector`.
 */
export const version: string = "[VI]{{inject}}[/VI]";
