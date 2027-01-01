# @wolfstar/plugin-i18next

## 5.1.0

### Minor Changes

- [#361](https://github.com/wolfstar-project/plugins/pull/361) [`7127791`](https://github.com/wolfstar-project/plugins/commit/71277912cc6e34737e178e281dca88f3593d16ac) - Add the `resources` option: the translations themselves, by language and namespace, for a runtime with no languages directory to read, such as a Cloudflare Worker Thanks [@wolfstarbot](https://github.com/wolfstarbot)!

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

- [#296](https://github.com/wolfstar-project/plugins/pull/296) [`d38a9a7`](https://github.com/wolfstar-project/plugins/commit/d38a9a7e8ab21254cf6e5e20b0a1f88859fe7bce) - fix(deps): update dependency @sapphire/result to v3 Thanks [@renovate](https://github.com/apps/renovate)!

## 4.0.0

### Major Changes

- [#306](https://github.com/wolfstar-project/plugins/pull/306) [`b29acf2`](https://github.com/wolfstar-project/plugins/commit/b29acf246f18cec55a510f14594c45eeed7f0b6b) - feat!: require Node.js 24 or newer (`engines.node` is now `>=24`) in the packages that depend on `@sapphire/*`. Node.js 22 is no longer supported by these packages.

### Minor Changes

- [#307](https://github.com/wolfstar-project/plugins/pull/307) [`97f3ffc`](https://github.com/wolfstar-project/plugins/commit/97f3ffcd91e229f0e3d3ff145899406ee46ba2e2) - Update `i18next` to v27. The handler already sets `fallbackLng`, turns `escapeValue` off and registers its backend on the default instance, so its own code needs no change, but the defaults of i18next 27 apply to every application that does not override them through the `i18next` option: an empty translation falls back to the fallback language, the default or the key (`returnEmptyString: false`), a language code without a region such as `EN` is lower-cased to `en`, and `t()` types require the interpolation options of a string with `{{variables}}` (`strictInterpolationChecks`). Set `returnEmptyString: true` or `cleanCode: false` in the `i18next` option, or `strictInterpolationChecks: false` in `CustomTypeOptions`, to keep the old behavior. See the [i18next migration guide](https://www.i18next.com/misc/migration-guide#v26.x.x-to-v27.0.0).

### Patch Changes

- [#307](https://github.com/wolfstar-project/plugins/pull/307) [`97f3ffc`](https://github.com/wolfstar-project/plugins/commit/97f3ffcd91e229f0e3d3ff145899406ee46ba2e2) - fix(deps): update all non-major dependencies

- [#298](https://github.com/wolfstar-project/plugins/pull/298) [`e4f803b`](https://github.com/wolfstar-project/plugins/commit/e4f803b245662738d80ff662e63d2cb857378ae1) - fix(deps): update dependency @sapphire/utilities to v4 Thanks [@renovate](https://github.com/apps/renovate)!

- [#302](https://github.com/wolfstar-project/plugins/pull/302) [`37abb99`](https://github.com/wolfstar-project/plugins/commit/37abb99a6960873866072f8676462b4636efc09a) - fix(deps): update dependency @sapphire/pieces to v5 Thanks [@renovate](https://github.com/apps/renovate)!

## 3.0.1

### Patch Changes

- [#272](https://github.com/wolfstar-project/plugins/pull/272) [`c31b79b`](https://github.com/wolfstar-project/plugins/commit/c31b79b66d24aee42deac92159a2a5cfd38b8ca4) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!

## 3.0.0

### Major Changes

- [#275](https://github.com/wolfstar-project/plugins/pull/275) [`c0e5db0`](https://github.com/wolfstar-project/plugins/commit/c0e5db0d40719ab9a650460e030fbf92c6a6e58b) - Require Node.js 22 or later. Node.js 20 is no longer supported.

### Patch Changes

- [#275](https://github.com/wolfstar-project/plugins/pull/275) [`c0e5db0`](https://github.com/wolfstar-project/plugins/commit/c0e5db0d40719ab9a650460e030fbf92c6a6e58b) - Accept `@wolfstar/kit` 0.3 and `@wolfstar/schema` 0.12 as peers, next to the previous ranges.

## 2.3.1

### Patch Changes

- [#240](https://github.com/wolfstar-project/plugins/pull/240) [`16d62bd`](https://github.com/wolfstar-project/plugins/commit/16d62bdd9a7850d4451082ab6193f8300b924c0b) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!

- [#267](https://github.com/wolfstar-project/plugins/pull/267) [`a1ad4fb`](https://github.com/wolfstar-project/plugins/commit/a1ad4fbddd9776b283df76d1ebb338997b56e805) - fix(deps): update dependency chokidar to v6 Thanks [@renovate](https://github.com/apps/renovate)!

## 2.3.0

### Minor Changes

- [#259](https://github.com/wolfstar-project/plugins/pull/259) [`e9c503d`](https://github.com/wolfstar-project/plugins/commit/e9c503da60e60a732bc916250c0d875919a9714c) - Every module sets `meta.configKey`, so an application writes a module's options under its own top-level key of `stars.config` (`api`, `broker`, `cache`, `gateway`, `i18n`, `logger`, `scheduledTasks`, `sharder`, `subcommandsAdvanced`) instead of the `[specifier, options]` tuple of `modules`. The tuple still works and is merged over the key. The key is typed in `defineConfig` once the module is imported in `stars.config.ts`; `cache`, `gateway`, `sharder` and `subcommandsAdvanced` take no options yet and only reserve their name.

  The `@wolfstar/kit` peer range moves from `^0.1.0` to `^0.2.0`, the first version that reads `configKey`, and `@wolfstar/schema` (`^0.9.0`) is a new optional peer that carries the `StarsConfig` type the keys extend. A project on `@wolfstar/kit` 0.1 has to update it.

## 2.2.0

### Minor Changes

- [#188](https://github.com/wolfstar-project/plugins/pull/188) [`523e0e7`](https://github.com/wolfstar-project/plugins/commit/523e0e7f2504400b31f200f9a4a00953b47bf3a9) - Add `@wolfstar/plugin-i18next/module` and `@wolfstar/plugin-i18next/plugin`: list the module in `modules` in `stars.config`, or pass the `definePlugin` factory to `plugins`. Both need framework 6.1 (and `@wolfstar/kit` for the module); `./register` is unchanged and still supports framework v3, v5 and v6.

## 2.1.2

### Patch Changes

- [#176](https://github.com/wolfstar-project/plugins/pull/176) [`c989f83`](https://github.com/wolfstar-project/plugins/commit/c989f8396af21be2038ffbb513e38eb1189ccbde) - Accept `@wolfstar/http-framework` v6 in the peer range (`|| ^6.0.0`).

## 2.1.1

### Patch Changes

- [#132](https://github.com/wolfstar-project/plugins/pull/132) [`5e1ac23`](https://github.com/wolfstar-project/plugins/commit/5e1ac23370c481962be408c21d832cce5a2ffda6) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!

## 2.1.0

### Minor Changes

- [#116](https://github.com/wolfstar-project/plugins/pull/116) [`56ead81`](https://github.com/wolfstar-project/plugins/commit/56ead8126bb448a191897c562f0b62e9ae0c16bc) - feat: export `T`, `FT`, `resolveKey`, `resolveUserKey`, `TypedT` and `TypedFT` again as deprecated compatibility shims with `@wolfstar/http-framework-i18n`'s names and signatures, so a migration only has to rename the module specifier instead of failing at load time with `does not provide an export named 'T'` ([#114](https://github.com/wolfstar-project/plugins/issues/114))

### Patch Changes

- [#60](https://github.com/wolfstar-project/plugins/pull/60) [`0540e1c`](https://github.com/wolfstar-project/plugins/commit/0540e1cb500b85e70219ea56bd28d0a1dc93caa4) - fix(deps): update dependency i18next to v26 Thanks [@renovate](https://github.com/apps/renovate)!

- [#116](https://github.com/wolfstar-project/plugins/pull/116) [`56ead81`](https://github.com/wolfstar-project/plugins/commit/56ead8126bb448a191897c562f0b62e9ae0c16bc) - fix: accept `@wolfstar/http-framework` v5 as a peer dependency (`^3.1.0 || ^5.0.0`), so v5 projects no longer install the plugin with an unmet peer ([#115](https://github.com/wolfstar-project/plugins/issues/115))

## 2.0.4

### Patch Changes

- [#86](https://github.com/wolfstar-project/plugins/pull/86) [`15332ef`](https://github.com/wolfstar-project/plugins/commit/15332ef94b27f3b2140b3560cda77e456d685384) - Fix TypeScript overload resolution in `getSupportedLanguageT`, `getSupportedUserLanguageT`, and `fetchKey` when `key` is a union type (such as a ternary expression).

  Previously, these functions used a single generic signature with a union-typed rest parameter. When `key` was a union, TypeScript failed to resolve the candidate tuple properly and rejected valid options objects as if they were positional `defaultValue` strings. Each call shape is now declared as an independent overload, while the original generic signature is retained as a deprecated trailing overload for full backward compatibility.

## 2.0.3

### Patch Changes

- [#75](https://github.com/wolfstar-project/plugins/pull/75) [`80bf45b`](https://github.com/wolfstar-project/plugins/commit/80bf45bb21f4d474a6c9dc72049ddb704669357e) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!

## 2.0.2

### Patch Changes

- [#70](https://github.com/wolfstar-project/plugins/pull/70) [`9fad109`](https://github.com/wolfstar-project/plugins/commit/9fad109a5a84f609e5c3f9cc7d87e2d86874fbf9) - Validate every published subpath export with `are-the-types-wrong`, not just the main entrypoint.

  `createTsdownOptions` hardcoded `attw.entrypoints` to `["."]`, so the `./register` export of each
  package shipped unchecked. It now accepts an `attwEntrypoints` option, and all packages list their
  real entrypoints.

## 2.0.1

### Patch Changes

- [#62](https://github.com/wolfstar-project/plugins/pull/62) [`4576021`](https://github.com/wolfstar-project/plugins/commit/4576021dad1e674ed46aff5545f7a337aa6809d0) - Fix the typed-key helpers introduced in v2.0.0 under a real
  [`@wolfstar/i18next-type-generator`](https://www.npmjs.com/package/@wolfstar/i18next-type-generator)
  augmentation, which was never exercised before: every fully-qualified `<namespace>:<key>` string
  (the shape `getSupportedLanguageT`, `getSupportedUserLanguageT`, `container.i18n.format`, `fetchKey`
  and the builder helpers all expect) failed to typecheck once `CustomTypeOptions.resources` declared
  more than one namespace, and `container.i18n.format`/`fetchKey` failed to typecheck at all.

  Namespace-prefixed keys are now typed against every namespace `CustomTypeOptions.resources` declares
  (previously only i18next's own `DefaultNamespace`, which is what left non-default namespaces
  unreachable) through the new `AnyNamespace` type. The generic `Ret` these functions and
  `InternationalizationHandler#format` compute their return type through had an invalid default that
  violated its own constraint as soon as it resolved to something narrower than `string` — dropped in
  favour of letting it resolve from the constraint, matching how i18next's own `t()` overloads are
  typed.

  `@wolfstar/i18next-type-generator` is now an optional peer dependency: nothing at runtime depends on
  it, but it is the tool that produces the `CustomTypeOptions` augmentation these helpers key off. A
  new `tests/typedConsumption.test.ts`, checked by a dedicated `tsconfig.consumption.json` wired into
  the package's `typecheck` script, runs the public API against types generated from the test fixtures
  so a regression like this is caught continuously.

## 2.0.0

### Major Changes

- [#57](https://github.com/wolfstar-project/plugins/pull/57) [`33d1278`](https://github.com/wolfstar-project/plugins/commit/33d12782fb25e0e5c36008b79f67d6232ebf4ef5) - Drop the branded-key helpers in favour of i18next's native TypeScript support, porting
  [wolfstar-project/stars-components#30](https://github.com/wolfstar-project/stars-components/pull/30).

  **Breaking:** `T`, `FT`, `resolveKey`, `resolveUserKey`, `TypedT`, `TypedFT`, `Value`, `Values` and
  `Difference` were removed. Keys are now plain strings typed through the `CustomTypeOptions`
  augmentation generated by
  [`@wolfstar/i18next-type-generator`](https://www.npmjs.com/package/@wolfstar/i18next-type-generator),
  and `resolveKey(target, key, options)` becomes `getSupportedLanguageT(target, key, options)` (and
  `resolveUserKey` its `getSupportedUserLanguageT` counterpart), keeping the call shape those helpers
  had.

  `LocalePrefixKey` is no longer hardcoded to `commands/<file>:<key>`; it is now
  `` `${string}${LocaleSeparator}${string}` ``, with the new `LocaleSeparator` type read from
  i18next's `TypeOptions["nsSeparator"]`.

  `getSupportedLanguageT` and `getSupportedUserLanguageT` resolve the key when one is passed, and
  still return the bound `TFunction` when it is not.

  The `TFunction` augmentation that declares `lng`, `lngs`, `ns` and `keyPrefix` is kept, so code
  reading the language off a bound function still compiles: i18next assigns those on every function
  `getFixedT` returns but does not type them.

  `InternationalizationHandler#getT` takes an optional namespace and returns a `TFunction<Ns>` bound
  to it, so its keys can be written without the `<namespace>:` prefix.

### Patch Changes

- [#47](https://github.com/wolfstar-project/plugins/pull/47) [`e21b2a8`](https://github.com/wolfstar-project/plugins/commit/e21b2a8fcd9948b515b5928c994e4cf4a7722346) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!

- [#59](https://github.com/wolfstar-project/plugins/pull/59) [`f5376bc`](https://github.com/wolfstar-project/plugins/commit/f5376bc5972f021102a2d83201456c11ae1bd2c5) - fix(deps): update dependency chokidar to v5 Thanks [@renovate](https://github.com/apps/renovate)!

- [#56](https://github.com/wolfstar-project/plugins/pull/56) [`fdf96b2`](https://github.com/wolfstar-project/plugins/commit/fdf96b2d97f50e9caf47264960dccd9b47da2e97) - Document how to migrate from the deprecated
  [`@wolfstar/http-framework-i18n`](https://www.npmjs.com/package/@wolfstar/http-framework-i18n) in the
  README, including the bootstrap diff and a table mapping every removed export to its replacement.

## 1.0.0

### Major Changes

- [#50](https://github.com/wolfstar-project/plugins/pull/50) [`2db769d`](https://github.com/wolfstar-project/plugins/commit/2db769d8ef0d92388cab9c11b6ef96f8be194233) - feat: add `@wolfstar/plugin-i18next`

  An internationalization layer for `@wolfstar/http-framework` powered by `i18next` and
  `@wolfstar/i18next-backend`, merging `@wolfstar/http-framework-i18n` (HTTP-interaction helpers, typed
  `T` / `FT` keys, builder localization) with the plugin architecture of `@sapphire/plugin-i18next`
  (`container.i18n`, `InternationalizationHandler`, custom `fetchLanguage`, formatters and HMR).

  Register it before creating the client:

  ```typescript
  import "@wolfstar/plugin-i18next/register";
  ```

### Minor Changes

- [#53](https://github.com/wolfstar-project/plugins/pull/53) [`6cc8e72`](https://github.com/wolfstar-project/plugins/commit/6cc8e725610c011c61b8ad9210bc845f2e7288cd) - feat(plugin-i18next): accept guild, channel and message targets

  `Target` was `Interaction` only, so the guild, channel and message targets `@sapphire/plugin-i18next`
  supports had no equivalent here — the note in [#50](https://github.com/wolfstar-project/plugins/issues/50) about dropping the `Message` / `Guild` /
  `BaseInteraction` union in favour of raw `APIInteraction` payloads left that gap open.

  `Target` is now `Interaction | MessageTarget | ChannelTarget | GuildTarget`, and every helper
  (`getSupportedLanguageName`, `getSupportedUserLanguageName`, their `…T` variants, `resolveKey`,
  `resolveUserKey`, `fetchLanguage`, `fetchT`, `fetchKey`) accepts all four. `APIGuild`, `APIChannel`
  and `APIMessage` satisfy the matching target structurally, so payloads can be passed straight
  through.

  Since the framework receives raw JSON rather than `discord.js` class instances, the members are told
  apart by shape: an interaction has `locale`, a message has `channel_id`, a channel has `type`, and
  anything left is a guild.

  A guild resolves its language from `preferred_locale`, mirroring `Guild#preferredLocale` in Sapphire.
  Channels and messages carry no locale, so the synchronous helpers fall back to `defaultName` for
  them; `InternationalizationContext` now also carries `preferredLocale`, and the hook keeps receiving
  `guildId`, `channelId` and `userId` so an asynchronous lookup can resolve them.

  Interaction behaviour is unchanged.

### Patch Changes

- [#52](https://github.com/wolfstar-project/plugins/pull/52) [`2bd2760`](https://github.com/wolfstar-project/plugins/commit/2bd276061ff905e211e035b2295245cf25d1f84a) - fix(plugin-i18next): honour `defaultName` and register resources added by HMR

  Two issues found in review of [#50](https://github.com/wolfstar-project/plugins/issues/50):

  `getSupportedLanguageName` and `getSupportedUserLanguageName` returned a hard-coded `'en-US'` when
  none of the interaction's locales was loaded, so `InternationalizationOptions.defaultName` was never
  consulted. A bot with only `es-ES` loaded and `defaultName: 'es-ES'` made `fetchT` throw
  `ReferenceError: Invalid language (en-US)` on any interaction with an unmatched locale. Both helpers
  now fall back to `defaultName` when it is a loaded Discord locale, and only then to `'en-US'`.

  The HMR watcher subscribed to `change` and `unlink` only, so adding a locale directory or a namespace
  file (`addDir` / `add`) triggered no reload, and `reloadResources` never registered anything
  discovered after `init`. It now watches additions and deletions of both files and directories, calls
  `i18next.loadLanguages` / `loadNamespaces` for what appeared since startup, and keeps
  `InternationalizationHandler#languages` and `#namespaces` in sync. Reloads are serialized, since a
  single edit can emit several events.

  `hmr.options.ignoreInitial` now defaults to `true`, otherwise chokidar replays an `add` per existing
  translation file on startup. The watcher is exposed as `I18nextPlugin.watcher` so it can be closed on
  shutdown.
