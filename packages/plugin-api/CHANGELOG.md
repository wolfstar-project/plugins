# @wolfstar/plugin-api

## 5.0.1

### Patch Changes

- [#351](https://github.com/wolfstar-project/plugins/pull/351) [`0421443`](https://github.com/wolfstar-project/plugins/commit/04214437367ce65b03fe4741ee547f72fb9c71aa) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!

## 5.0.0

### Major Changes

- [#339](https://github.com/wolfstar-project/plugins/pull/339) [`34c9913`](https://github.com/wolfstar-project/plugins/commit/34c991389267f4b4a65849876b4c7df1e0abb22c) - Remove the legacy `./register` entrypoint and its `Plugin` class. Activate the plugin through `./module` in `modules` of `stars.config`, or pass the `./plugin` factory to `plugins` or `Client.use`.

  The `@wolfstar/http-framework` peer range is now `^6.1.0 || ^7.0.0`. Framework 3 and 5 are no longer supported.

  If you build with the Stars CLI, list the module in `modules` or set `future.compatibilityVersion: 7`. Older compatibility versions import `<package>/register`, which no longer exists.

## 4.0.3

### Patch Changes

- [#333](https://github.com/wolfstar-project/plugins/pull/333) [`0263ec6`](https://github.com/wolfstar-project/plugins/commit/0263ec60fa768959fc6cf9ab486912c50653bed3) - Update non-major runtime dependencies.

- [#329](https://github.com/wolfstar-project/plugins/pull/329) [`9025e2c`](https://github.com/wolfstar-project/plugins/commit/9025e2cd3e8274775caf8f99bf173758e9294553) - Update non-major dependencies.

- [#332](https://github.com/wolfstar-project/plugins/pull/332) [`84c2eb7`](https://github.com/wolfstar-project/plugins/commit/84c2eb7da487b7266ff3624325a14c77319d0e08) - Register the `./register` entrypoints as object plugins, so `@wolfstar/http-framework` 6.1.0 and later no longer warns with `HTTP_FRAMEWORK_LEGACY_PLUGIN`. Older versions keep using the hook registration methods. Thanks [@lorypelli](https://github.com/lorypelli)!

## 4.0.2

### Patch Changes

- [#324](https://github.com/wolfstar-project/plugins/pull/324) [`f1c6620`](https://github.com/wolfstar-project/plugins/commit/f1c66206ee57ac5ac223f883dff65f1d76d5c204) - fix(deps): update wolfstar stack (major) Thanks [@renovate](https://github.com/apps/renovate)!

## 4.0.1

### Patch Changes

- [#281](https://github.com/wolfstar-project/plugins/pull/281) [`14118e6`](https://github.com/wolfstar-project/plugins/commit/14118e6fe15102791bcc46c6c165944dfcde2dae) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!

## 4.0.0

### Major Changes

- [#306](https://github.com/wolfstar-project/plugins/pull/306) [`b29acf2`](https://github.com/wolfstar-project/plugins/commit/b29acf246f18cec55a510f14594c45eeed7f0b6b) - feat!: require Node.js 24 or newer (`engines.node` is now `>=24`) in the packages that depend on `@sapphire/*`. Node.js 22 is no longer supported by these packages.

### Patch Changes

- [#302](https://github.com/wolfstar-project/plugins/pull/302) [`37abb99`](https://github.com/wolfstar-project/plugins/commit/37abb99a6960873866072f8676462b4636efc09a) - fix(deps): update dependency @sapphire/pieces to v5 Thanks [@renovate](https://github.com/apps/renovate)!

## 3.0.1

### Patch Changes

- [#272](https://github.com/wolfstar-project/plugins/pull/272) [`c31b79b`](https://github.com/wolfstar-project/plugins/commit/c31b79b66d24aee42deac92159a2a5cfd38b8ca4) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!

## 3.0.0

### Major Changes

- [#275](https://github.com/wolfstar-project/plugins/pull/275) [`c0e5db0`](https://github.com/wolfstar-project/plugins/commit/c0e5db0d40719ab9a650460e030fbf92c6a6e58b) - Require Node.js 22 or later. Node.js 20 is no longer supported.

### Patch Changes

- [#275](https://github.com/wolfstar-project/plugins/pull/275) [`c0e5db0`](https://github.com/wolfstar-project/plugins/commit/c0e5db0d40719ab9a650460e030fbf92c6a6e58b) - Accept `@wolfstar/kit` 0.3 and `@wolfstar/schema` 0.12 as peers, next to the previous ranges.

## 2.2.1

### Patch Changes

- [#240](https://github.com/wolfstar-project/plugins/pull/240) [`16d62bd`](https://github.com/wolfstar-project/plugins/commit/16d62bdd9a7850d4451082ab6193f8300b924c0b) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!

## 2.2.0

### Minor Changes

- [#259](https://github.com/wolfstar-project/plugins/pull/259) [`e9c503d`](https://github.com/wolfstar-project/plugins/commit/e9c503da60e60a732bc916250c0d875919a9714c) - Every module sets `meta.configKey`, so an application writes a module's options under its own top-level key of `stars.config` (`api`, `broker`, `cache`, `gateway`, `i18n`, `logger`, `scheduledTasks`, `sharder`, `subcommandsAdvanced`) instead of the `[specifier, options]` tuple of `modules`. The tuple still works and is merged over the key. The key is typed in `defineConfig` once the module is imported in `stars.config.ts`; `cache`, `gateway`, `sharder` and `subcommandsAdvanced` take no options yet and only reserve their name.

  The `@wolfstar/kit` peer range moves from `^0.1.0` to `^0.2.0`, the first version that reads `configKey`, and `@wolfstar/schema` (`^0.9.0`) is a new optional peer that carries the `StarsConfig` type the keys extend. A project on `@wolfstar/kit` 0.1 has to update it.

## 2.1.1

### Patch Changes

- [#181](https://github.com/wolfstar-project/plugins/pull/181) [`12f284c`](https://github.com/wolfstar-project/plugins/commit/12f284c739321908bfecfcaa702afcae0be0d0eb) - fix(deps): update dependency undici to v8 Thanks [@renovate](https://github.com/apps/renovate)!

## 2.1.0

### Minor Changes

- [#194](https://github.com/wolfstar-project/plugins/pull/194) [`0199279`](https://github.com/wolfstar-project/plugins/commit/01992796d7379c891b435f28b9d4788ad7cfe95e) - Add `@wolfstar/plugin-api/module` and `@wolfstar/plugin-api/plugin`: list the module in `modules` in `stars.config`, or pass the `definePlugin` factory to `plugins`. Both need framework 6.1 (and `@wolfstar/kit` for the module); `./register` is unchanged and still supports framework v3, v5 and v6.

## 2.0.1

### Patch Changes

- [#180](https://github.com/wolfstar-project/plugins/pull/180) [`040a747`](https://github.com/wolfstar-project/plugins/commit/040a747998949fb863bf21a6b417a279f8d1e84e) - fix(deps): update dependency cookie-es to v3 Thanks [@renovate](https://github.com/apps/renovate)!

- [#176](https://github.com/wolfstar-project/plugins/pull/176) [`c989f83`](https://github.com/wolfstar-project/plugins/commit/c989f8396af21be2038ffbb513e38eb1189ccbde) - Accept `@wolfstar/http-framework` v6 in the peer range (`|| ^6.0.0`).

## 2.0.0

### Major Changes

- [#161](https://github.com/wolfstar-project/plugins/pull/161) [`32fb7ea`](https://github.com/wolfstar-project/plugins/commit/32fb7ea598e58a2fc7e5096be1edeac714c0dc80) - Align with `@sapphire/plugin-api` 8.3.1 (everything except auth). Breaking changes:

  - Renames: `ApiServer` → `Server`, `ApiServerEvent` → `ServerEvent`, `ApiServerOptions` → `ServerOptions`, `ApiServerEvents` → `ServerEvents`, `ApiPlugin` → `Api`, `HttpMethod` → `MethodName`.
  - A route declared with no methods no longer defaults to `GET`; it matches nothing (its path answers `404`).
  - `ApiResponse#json(data)` no longer takes a status code (use `status(code).json(data)`); response helpers return `void`.
  - `ApiRequest#readBodyJson` is not generic and returns `unknown`, the `limit` parameter is gone (use `maximumBodyLength`), and `request.query` is a plain record.
  - `OPTIONS` answers `200` with an empty body, and `404`/`405` from the `headers` middleware have empty bodies.
  - Listener piece names are PascalCase, and `ServerEvent.Error` carries an optional request/response.
  - Requires Node.js `>=20.18.1` and `@wolfstar/http-framework` `^3.6.0 || ^5.0.0`.

  Added: `CookieStore` and the `cookies` middleware, body readers (`readBody*`, `readValidatedBody*`, `asWeb`), the full `ApiResponse` helper set, `ServerOptions.prefix`, per-route `maximumBodyLength`, the `MiddlewareSuccess`/`MiddlewareFailure` events, full router (`RouterBranch`/`RouterNode`) parity, `HttpCodes`, and a `version` export.

  Fixed relative to upstream: router path/removal/`supportedMethods` bugs, `Server#connect()` rejecting instead of throwing uncaught when the port is in use, and cookie parsing that crashed on malformed `Cookie` headers.

## 1.1.7

### Patch Changes

- [#125](https://github.com/wolfstar-project/plugins/pull/125) [`27f8d59`](https://github.com/wolfstar-project/plugins/commit/27f8d59bec0d0bd193be4ab27f86e893e19afa32) - fix: accept `@wolfstar/http-framework` v5 as a peer dependency (`^3.0.0 || ^5.0.0`), so v5 projects no longer install the plugin with an unmet peer ([#121](https://github.com/wolfstar-project/plugins/issues/121))

## 1.1.6

### Patch Changes

- [#75](https://github.com/wolfstar-project/plugins/pull/75) [`80bf45b`](https://github.com/wolfstar-project/plugins/commit/80bf45bb21f4d474a6c9dc72049ddb704669357e) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!

## 1.1.5

### Patch Changes

- [#70](https://github.com/wolfstar-project/plugins/pull/70) [`9fad109`](https://github.com/wolfstar-project/plugins/commit/9fad109a5a84f609e5c3f9cc7d87e2d86874fbf9) - Validate every published subpath export with `are-the-types-wrong`, not just the main entrypoint.

  `createTsdownOptions` hardcoded `attw.entrypoints` to `["."]`, so the `./register` export of each
  package shipped unchecked. It now accepts an `attwEntrypoints` option, and all packages list their
  real entrypoints.

## 1.1.4

### Patch Changes

- [#47](https://github.com/wolfstar-project/plugins/pull/47) [`e21b2a8`](https://github.com/wolfstar-project/plugins/commit/e21b2a8fcd9948b515b5928c994e4cf4a7722346) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!

## 1.1.3

### Patch Changes

- [#26](https://github.com/wolfstar-project/plugins/pull/26) [`75ecd8f`](https://github.com/wolfstar-project/plugins/commit/75ecd8ff9ad0f91ccc01e28dce530091398d0e85) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!

## 1.1.2

### Patch Changes

- [#13](https://github.com/wolfstar-project/plugins/pull/13) [`9c303e0`](https://github.com/wolfstar-project/plugins/commit/9c303e0cb68d1c8d781db3fb9f053f766545ee6f) - Fix repository URL in package.json to point to the plugins repository

## 1.1.1

### Patch Changes

- Republish `@wolfstar/plugin-api` after fixing the npm trusted-publishing configuration that prevented earlier releases from reaching the registry.

## 1.1.0

### Minor Changes

- Add `@wolfstar/plugin-api`: standalone REST API server plugin for `@wolfstar/http-framework` with routes, middlewares, and router.
