// The side-effecting entrypoint every `@wolfstar/plugin-*` package ships: the Stars CLI build (`@wolfstar/cli`)
// imports `@wolfstar/plugin-command-data/register` for each such dependency of a project.
//
// It is intentionally a no-op: the plugin exposes bot data over HTTP and needs an `auth` option, so it is only ever
// activated on purpose, by listing the package in `modules` in `stars.config` or by passing `commandData()` to
// `plugins` / `Client.use`. Nothing mounts because the package is installed.

// oxlint-disable-next-line unicorn/require-module-specifiers -- `export {}` is what keeps an empty entrypoint a module.
export {};
