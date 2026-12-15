// The side-effecting entrypoint every `@wolfstar/plugin-*` package ships: the Stars CLI build (`@wolfstar/cli`)
// imports `@wolfstar/plugin-linked-roles/register` for each such dependency of a project.
//
// It is intentionally a no-op: the plugin is registered by listing the package in `modules` in `stars.config`, or by
// passing `linkedRoles()` to `plugins` / `Client.use`. It needs a metadata list and checkers, which a bare import
// cannot provide.

// oxlint-disable-next-line unicorn/require-module-specifiers -- `export {}` is what keeps an empty entrypoint a module.
export {};
