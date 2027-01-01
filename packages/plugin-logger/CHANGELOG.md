# @wolfstar/plugin-logger

## 0.7.2

### Patch Changes

- [#364](https://github.com/wolfstar-project/plugins/pull/364) [`6e8368f`](https://github.com/wolfstar-project/plugins/commit/6e8368f07d69b60cf02be444dbe370a8ea14f96a) - Keep the evlog interaction events from failing every command on Cloudflare Workers, which do not support `AsyncLocalStorage#enterWith` Thanks [@wolfstarbot](https://github.com/wolfstarbot)!

## 0.7.1

### Patch Changes

- [#351](https://github.com/wolfstar-project/plugins/pull/351) [`0421443`](https://github.com/wolfstar-project/plugins/commit/04214437367ce65b03fe4741ee547f72fb9c71aa) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!

## 0.7.0

### Minor Changes

- [#339](https://github.com/wolfstar-project/plugins/pull/339) [`34c9913`](https://github.com/wolfstar-project/plugins/commit/34c991389267f4b4a65849876b4c7df1e0abb22c) - Breaking, under 0.x: remove the `./register` entrypoint. Activate the plugin through its module in `modules` of `stars.config`, or through its `./plugin` factory where it has one.

  Every `@wolfstar/http-framework` peer range is now `^6.1.0 || ^7.0.0`. Framework 3 and 5 are no longer supported.

  If you build with the Stars CLI, list the module in `modules` or set `future.compatibilityVersion: 7`. Older compatibility versions import `<package>/register`, which no longer exists.

## 0.6.5

### Patch Changes

- [#329](https://github.com/wolfstar-project/plugins/pull/329) [`9025e2c`](https://github.com/wolfstar-project/plugins/commit/9025e2cd3e8274775caf8f99bf173758e9294553) - Update non-major dependencies.

- [#332](https://github.com/wolfstar-project/plugins/pull/332) [`84c2eb7`](https://github.com/wolfstar-project/plugins/commit/84c2eb7da487b7266ff3624325a14c77319d0e08) - Register the `./register` entrypoints as object plugins, so `@wolfstar/http-framework` 6.1.0 and later no longer warns with `HTTP_FRAMEWORK_LEGACY_PLUGIN`. Older versions keep using the hook registration methods. Thanks [@lorypelli](https://github.com/lorypelli)!

## 0.6.4

### Patch Changes

- [#324](https://github.com/wolfstar-project/plugins/pull/324) [`f1c6620`](https://github.com/wolfstar-project/plugins/commit/f1c66206ee57ac5ac223f883dff65f1d76d5c204) - fix(deps): update wolfstar stack (major) Thanks [@renovate](https://github.com/apps/renovate)!

## 0.6.3

### Patch Changes

- [#281](https://github.com/wolfstar-project/plugins/pull/281) [`14118e6`](https://github.com/wolfstar-project/plugins/commit/14118e6fe15102791bcc46c6c165944dfcde2dae) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!

## 0.6.2

### Patch Changes

- [#307](https://github.com/wolfstar-project/plugins/pull/307) [`97f3ffc`](https://github.com/wolfstar-project/plugins/commit/97f3ffcd91e229f0e3d3ff145899406ee46ba2e2) - fix(deps): update all non-major dependencies

## 0.6.1

### Patch Changes

- [#272](https://github.com/wolfstar-project/plugins/pull/272) [`c31b79b`](https://github.com/wolfstar-project/plugins/commit/c31b79b66d24aee42deac92159a2a5cfd38b8ca4) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!

## 0.6.0

### Minor Changes

- [#275](https://github.com/wolfstar-project/plugins/pull/275) [`c0e5db0`](https://github.com/wolfstar-project/plugins/commit/c0e5db0d40719ab9a650460e030fbf92c6a6e58b) - Require Node.js 22 or later. Node.js 20 is no longer supported.

### Patch Changes

- [#275](https://github.com/wolfstar-project/plugins/pull/275) [`c0e5db0`](https://github.com/wolfstar-project/plugins/commit/c0e5db0d40719ab9a650460e030fbf92c6a6e58b) - Accept `@wolfstar/kit` 0.3 and `@wolfstar/schema` 0.12 as peers, next to the previous ranges.

## 0.5.1

### Patch Changes

- [#240](https://github.com/wolfstar-project/plugins/pull/240) [`16d62bd`](https://github.com/wolfstar-project/plugins/commit/16d62bdd9a7850d4451082ab6193f8300b924c0b) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!

## 0.5.0

### Minor Changes

- [#259](https://github.com/wolfstar-project/plugins/pull/259) [`e9c503d`](https://github.com/wolfstar-project/plugins/commit/e9c503da60e60a732bc916250c0d875919a9714c) - Every module sets `meta.configKey`, so an application writes a module's options under its own top-level key of `stars.config` (`api`, `broker`, `cache`, `gateway`, `i18n`, `logger`, `scheduledTasks`, `sharder`, `subcommandsAdvanced`) instead of the `[specifier, options]` tuple of `modules`. The tuple still works and is merged over the key. The key is typed in `defineConfig` once the module is imported in `stars.config.ts`; `cache`, `gateway`, `sharder` and `subcommandsAdvanced` take no options yet and only reserve their name.

  The `@wolfstar/kit` peer range moves from `^0.1.0` to `^0.2.0`, the first version that reads `configKey`, and `@wolfstar/schema` (`^0.9.0`) is a new optional peer that carries the `StarsConfig` type the keys extend. A project on `@wolfstar/kit` 0.1 has to update it.

## 0.4.0

### Minor Changes

- [#232](https://github.com/wolfstar-project/plugins/pull/232) [`0dc1020`](https://github.com/wolfstar-project/plugins/commit/0dc1020dfa9eb71eb6fc971987437aa3aa7ac14a) - feat(plugin-logger)!: derive a shared `message`, `error` and `context` on every payload, and rework the Sentry, evlog and winston transports on top of them. `LogPayload` gains the three fields (see `createLogPayload`, for custom transports and tests). `SentryTransport` keeps the message and context next to an exception, can record breadcrumbs (`breadcrumbLevel`) and send Sentry Logs (`logLevel`), and flushes the client on close; the `@sentry/node` peer dependency is dropped. `EvlogTransport` now writes structured events through evlog's pipeline instead of flattened strings, maps all six levels, and flushes the `drain` on close; the `evlog` peer is raised to `^2.30.0`. `WinstonTransport` serialises errors, flags `fatal` entries, and no longer hangs when closed twice. The Stars module gains an `evlog` option that runs `initLogger` and adds the transport: `evlog: true`, or the options written inline (`env`, `sampling`, `redact`, `pipeline`, ...) with `drain` pointing to a file default-exporting `defineEvlogDrain(...)` (new `@wolfstar/plugin-logger/evlog/plugin` entry, whose default export is the plugin factory taking the drain directly outside Stars). The evlog plugin also emits one evlog wide event per interaction (command, component, modal, optionally autocomplete) with its outcome, error, duration and who/where, controlled by the `interactions` option, and `useInteractionLogger()` adds fields to it from the code of a command.

## 0.3.0

### Minor Changes

- [#187](https://github.com/wolfstar-project/plugins/pull/187) [`a548c51`](https://github.com/wolfstar-project/plugins/commit/a548c51642b1a119df6fe91e79fd5dd377bcca51) - Add `@wolfstar/plugin-logger/module` and `@wolfstar/plugin-logger/plugin`: list the module in `modules` in `stars.config`, or pass the `definePlugin` factory to `plugins`. Both need framework 6.1 (and `@wolfstar/kit` for the module); `./register` is unchanged and still supports framework v3, v5 and v6.

## 0.2.2

### Patch Changes

- [#176](https://github.com/wolfstar-project/plugins/pull/176) [`c989f83`](https://github.com/wolfstar-project/plugins/commit/c989f8396af21be2038ffbb513e38eb1189ccbde) - Accept `@wolfstar/http-framework` v6 in the peer range (`|| ^6.0.0`).

## 0.2.1

### Patch Changes

- [#125](https://github.com/wolfstar-project/plugins/pull/125) [`27f8d59`](https://github.com/wolfstar-project/plugins/commit/27f8d59bec0d0bd193be4ab27f86e893e19afa32) - fix: accept `@wolfstar/http-framework` v5 as a peer dependency (`^3.4.0 || ^5.0.0`), so v5 projects no longer install the plugin with an unmet peer ([#121](https://github.com/wolfstar-project/plugins/issues/121))

## 0.2.0

### Minor Changes

- [#70](https://github.com/wolfstar-project/plugins/pull/70) [`9fad109`](https://github.com/wolfstar-project/plugins/commit/9fad109a5a84f609e5c3f9cc7d87e2d86874fbf9) - Add `@wolfstar/plugin-logger`, a pluggable logger for `@wolfstar/http-framework` that replaces the
  deprecated `@wolfstar/logger`.

  It installs a `Logger` as `container.logger` through the `preGenericsInitialization` hook,
  implementing the framework's `ILogger` contract so migrating is a drop-in change. Instead of being
  hardcoded to `console`, it fans every entry out to a list of transports, each able to filter by its
  own level on top of the logger's.

  The package ships `ConsoleTransport` (the zero-dependency default) and `SentryTransport` in its core
  entrypoint, plus `ConsolaTransport`, `EvlogTransport`, and `WinstonTransport` behind the
  `./consola`, `./evlog`, and `./winston` subpaths. Every backend is an optional peer dependency whose
  instance is injected through the transport constructor, so the core stays free of runtime
  dependencies and consumers only install what they actually use.
