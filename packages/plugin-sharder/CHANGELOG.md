# @wolfstar/plugin-sharder

## 0.7.1

### Patch Changes

- [#351](https://github.com/wolfstar-project/plugins/pull/351) [`0421443`](https://github.com/wolfstar-project/plugins/commit/04214437367ce65b03fe4741ee547f72fb9c71aa) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!

## 0.7.0

### Minor Changes

- [#339](https://github.com/wolfstar-project/plugins/pull/339) [`34c9913`](https://github.com/wolfstar-project/plugins/commit/34c991389267f4b4a65849876b4c7df1e0abb22c) - Breaking, under 0.x: remove the `./register` entrypoint. Activate the plugin through its module in `modules` of `stars.config`, or through its `./plugin` factory where it has one.

  Every `@wolfstar/http-framework` peer range is now `^6.1.0 || ^7.0.0`. Framework 3 and 5 are no longer supported.

  If you build with the Stars CLI, list the module in `modules` or set `future.compatibilityVersion: 7`. Older compatibility versions import `<package>/register`, which no longer exists.

## 0.6.2

### Patch Changes

- [#329](https://github.com/wolfstar-project/plugins/pull/329) [`9025e2c`](https://github.com/wolfstar-project/plugins/commit/9025e2cd3e8274775caf8f99bf173758e9294553) - Update non-major dependencies.

## 0.6.1

### Patch Changes

- [#296](https://github.com/wolfstar-project/plugins/pull/296) [`d38a9a7`](https://github.com/wolfstar-project/plugins/commit/d38a9a7e8ab21254cf6e5e20b0a1f88859fe7bce) - fix(deps): update dependency @sapphire/result to v3 Thanks [@renovate](https://github.com/apps/renovate)!

## 0.6.0

### Minor Changes

- [#306](https://github.com/wolfstar-project/plugins/pull/306) [`b29acf2`](https://github.com/wolfstar-project/plugins/commit/b29acf246f18cec55a510f14594c45eeed7f0b6b) - feat!: require Node.js 24 or newer (`engines.node` is now `>=24`) in the packages that depend on `@sapphire/*`. Node.js 22 is no longer supported by these packages.

## 0.5.0

### Minor Changes

- [#287](https://github.com/wolfstar-project/plugins/pull/287) [`4de0802`](https://github.com/wolfstar-project/plugins/commit/4de08022de7562872513050f46d9955d878f8135) - `ShardClient#addExitHook` runs a hook before the shard stops with `process.exit` (on `exit()`, `restart()`, a close from the manager, or the manager going away), which skips `beforeExit`, so traces or metrics can be flushed first. `ShardManager#addDestroyHook` runs a hook at the end of `destroy()`, once the shards are closed.

## 0.4.1

### Patch Changes

- [#272](https://github.com/wolfstar-project/plugins/pull/272) [`c31b79b`](https://github.com/wolfstar-project/plugins/commit/c31b79b66d24aee42deac92159a2a5cfd38b8ca4) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!

## 0.4.0

### Minor Changes

- [#275](https://github.com/wolfstar-project/plugins/pull/275) [`c0e5db0`](https://github.com/wolfstar-project/plugins/commit/c0e5db0d40719ab9a650460e030fbf92c6a6e58b) - Require Node.js 22 or later. Node.js 20 is no longer supported.

### Patch Changes

- [#275](https://github.com/wolfstar-project/plugins/pull/275) [`c0e5db0`](https://github.com/wolfstar-project/plugins/commit/c0e5db0d40719ab9a650460e030fbf92c6a6e58b) - Accept `@wolfstar/kit` 0.3 and `@wolfstar/schema` 0.12 as peers, next to the previous ranges.

## 0.3.1

### Patch Changes

- [#240](https://github.com/wolfstar-project/plugins/pull/240) [`16d62bd`](https://github.com/wolfstar-project/plugins/commit/16d62bdd9a7850d4451082ab6193f8300b924c0b) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!

## 0.3.0

### Minor Changes

- [#259](https://github.com/wolfstar-project/plugins/pull/259) [`e9c503d`](https://github.com/wolfstar-project/plugins/commit/e9c503da60e60a732bc916250c0d875919a9714c) - Every module sets `meta.configKey`, so an application writes a module's options under its own top-level key of `stars.config` (`api`, `broker`, `cache`, `gateway`, `i18n`, `logger`, `scheduledTasks`, `sharder`, `subcommandsAdvanced`) instead of the `[specifier, options]` tuple of `modules`. The tuple still works and is merged over the key. The key is typed in `defineConfig` once the module is imported in `stars.config.ts`; `cache`, `gateway`, `sharder` and `subcommandsAdvanced` take no options yet and only reserve their name.

  The `@wolfstar/kit` peer range moves from `^0.1.0` to `^0.2.0`, the first version that reads `configKey`, and `@wolfstar/schema` (`^0.9.0`) is a new optional peer that carries the `StarsConfig` type the keys extend. A project on `@wolfstar/kit` 0.1 has to update it.

## 0.2.1

### Patch Changes

- [#217](https://github.com/wolfstar-project/plugins/pull/217) [`9c2113e`](https://github.com/wolfstar-project/plugins/commit/9c2113edbe4c362978f7b16c42aa375b702c9dd3) - Fix `ClusterStrategy` throwing `Array.prototype.some called on null or undefined` when `execArgv` or `args` are not given: only the given options are passed to `cluster.setupPrimary`, so Node keeps its defaults.

  A strategy throwing in `spawn` is now reported as a `ShardSpawnError` (carrying the cause) through `shardError` on every attempt, instead of being retried silently.

## 0.2.0

### Minor Changes

- [#190](https://github.com/wolfstar-project/plugins/pull/190) [`e2ff310`](https://github.com/wolfstar-project/plugins/commit/e2ff310297f611ebbe0a18685829f33a0749a62a) - Add `@wolfstar/plugin-sharder/module`: list it in `modules` in `stars.config` to add the package to the auto imports. It needs the optional `@wolfstar/kit` peer; the main entrypoint is unchanged.

## 0.1.1

### Patch Changes

- [#123](https://github.com/wolfstar-project/plugins/pull/123) [`354dec1`](https://github.com/wolfstar-project/plugins/commit/354dec1644b9485375a642b7fcd733cbe52b5489) - Add a `./register` subpath export. The Stars CLI build imports `<name>/register` for every `@wolfstar/plugin-*` dependency of a project, so these packages crashed their consumers at startup with `ERR_PACKAGE_PATH_NOT_EXPORTED`. The entrypoint is a no-op: none of them has an `@wolfstar/http-framework` `Plugin` hook to register.

## 0.1.0

### Minor Changes

- [#112](https://github.com/wolfstar-project/plugins/pull/112) [`2742425`](https://github.com/wolfstar-project/plugins/commit/2742425f29e839f760f91f8f1176a448edf70531) - Add `@wolfstar/plugin-sharder`, implementing discord.js's sharder RFC (discordjs/discord.js#8084) with the answers of its thread and its two drafts ([#7204](https://github.com/wolfstar-project/plugins/issues/7204), [#8859](https://github.com/wolfstar-project/plugins/issues/8859)). `ShardManager` spawns shards as child processes, cluster workers, worker threads, or on other machines through `ShardManagerProxy` (`NetworkStrategy`, over TLS), whose proxies serve one manager with failover or several at once, and route messages between shards directly, locally or to peer proxies; it lays gateway shards out automatically, paces identifies across every process, supervises crashes after Erlang/OTP (intensity, period, one-for-one/all/rest), and restarts or reshards with rolling spawns. `ShardClient` is the shard's side: statuses, messages, requests with timeouts, abort and partial broadcasts, gateway shard control, and `gatewayOptions`/`identifyThrottler` for `GatewayClient`. Every fallible operation has a `try*` twin returning a `Result<T, E>` (`@sapphire/result`), and request handlers may return one. Messages go through named, registrable handlers (JSON, V8, raw) and transformers (gzip, Brotli).
