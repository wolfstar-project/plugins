# @wolfstar/plugin-opentelemetry

## 0.4.1

### Patch Changes

- [#351](https://github.com/wolfstar-project/plugins/pull/351) [`0421443`](https://github.com/wolfstar-project/plugins/commit/04214437367ce65b03fe4741ee547f72fb9c71aa) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!

## 0.4.0

### Minor Changes

- [#339](https://github.com/wolfstar-project/plugins/pull/339) [`34c9913`](https://github.com/wolfstar-project/plugins/commit/34c991389267f4b4a65849876b4c7df1e0abb22c) - Breaking, under 0.x: remove the `./register` entrypoint. Activate the plugin through its module in `modules` of `stars.config`, or through its `./plugin` factory where it has one.

  Every `@wolfstar/http-framework` peer range is now `^6.1.0 || ^7.0.0`. Framework 3 and 5 are no longer supported.

  If you build with the Stars CLI, list the module in `modules` or set `future.compatibilityVersion: 7`. Older compatibility versions import `<package>/register`, which no longer exists.

## 0.3.3

### Patch Changes

- [#329](https://github.com/wolfstar-project/plugins/pull/329) [`9025e2c`](https://github.com/wolfstar-project/plugins/commit/9025e2cd3e8274775caf8f99bf173758e9294553) - Update non-major dependencies.

## 0.3.2

### Patch Changes

- [#324](https://github.com/wolfstar-project/plugins/pull/324) [`f1c6620`](https://github.com/wolfstar-project/plugins/commit/f1c66206ee57ac5ac223f883dff65f1d76d5c204) - fix(deps): update wolfstar stack (major) Thanks [@renovate](https://github.com/apps/renovate)!

## 0.3.1

### Patch Changes

- [#281](https://github.com/wolfstar-project/plugins/pull/281) [`14118e6`](https://github.com/wolfstar-project/plugins/commit/14118e6fe15102791bcc46c6c165944dfcde2dae) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!

## 0.3.0

### Minor Changes

- [#288](https://github.com/wolfstar-project/plugins/pull/288) [`73195fd`](https://github.com/wolfstar-project/plugins/commit/73195fd3f934cdd1c52617becc4ac8c30349dee6) - On a `GatewayClient` of `@wolfstar/plugin-gateway` 0.17 or later, the plugin opens one span per gateway dispatch, the root of a trace of its own, around its cache writes and listeners (`dispatches`, on by default, with `dispatches.ignore` for noisy types), and calls `flushTraces()` at the end of `GatewayClient#destroy` (`flushOnDestroy`, on by default). The README shows how to wire `flushTraces()` into the exit hooks of `@wolfstar/plugin-sharder`.

## 0.2.2

### Patch Changes

- [#272](https://github.com/wolfstar-project/plugins/pull/272) [`c31b79b`](https://github.com/wolfstar-project/plugins/commit/c31b79b66d24aee42deac92159a2a5cfd38b8ca4) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!

## 0.2.1

### Patch Changes

- [#275](https://github.com/wolfstar-project/plugins/pull/275) [`c0e5db0`](https://github.com/wolfstar-project/plugins/commit/c0e5db0d40719ab9a650460e030fbf92c6a6e58b) - Accept `@wolfstar/kit` 0.3 and `@wolfstar/schema` 0.12 as peers, next to the previous ranges.

## 0.2.0

### Minor Changes

- [#264](https://github.com/wolfstar-project/plugins/pull/264) [`37b50c7`](https://github.com/wolfstar-project/plugins/commit/37b50c7a181dfe877965f8a7b6e933b34cf5ac46) - Rename the interaction span attributes `wolfstar.interaction.kind`, `wolfstar.interaction.name` and `wolfstar.interaction.outcome` to `interaction.kind`, `interaction.name` and `interaction.outcome`. Update any dashboard or query that filters on the old names.

## 0.1.0

### Minor Changes

- [#262](https://github.com/wolfstar-project/plugins/pull/262) [`29293fc`](https://github.com/wolfstar-project/plugins/commit/29293fcd111eab81e44538e2d9446203020dcde4) - Add `@wolfstar/plugin-opentelemetry`, which traces a bot with OpenTelemetry.

  `@wolfstar/plugin-opentelemetry/preload`, loaded with `--import`, starts the SDK only on the main thread and only when an OTLP endpoint is set. It picks the exporter from `OTEL_EXPORTER_OTLP_PROTOCOL`, can add a Sentry exporter from `SENTRY_DSN` without leaking the headers of the first destination, redacts Discord tokens in `undici` spans, skips WebSocket handshakes and the transport of Sentry, and exports the last spans on `SIGTERM` without keeping the process alive.

  The `./plugin` (and the `./module`, under the `opentelemetry` key of `stars.config`) opens one span per command, handler and, on request, autocomplete, as the parent of the calls the command makes. `flushTraces()` exports the spans waiting in the batch from a shutdown path.
