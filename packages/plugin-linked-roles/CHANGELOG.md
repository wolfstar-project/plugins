# @wolfstar/plugin-linked-roles

## 0.2.1

### Patch Changes

- [#351](https://github.com/wolfstar-project/plugins/pull/351) [`0421443`](https://github.com/wolfstar-project/plugins/commit/04214437367ce65b03fe4741ee547f72fb9c71aa) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!
- Updated dependencies [[`0421443`](https://github.com/wolfstar-project/plugins/commit/04214437367ce65b03fe4741ee547f72fb9c71aa)]:
  - @wolfstar/plugin-api@5.0.1

## 0.2.0

### Minor Changes

- [#339](https://github.com/wolfstar-project/plugins/pull/339) [`34c9913`](https://github.com/wolfstar-project/plugins/commit/34c991389267f4b4a65849876b4c7df1e0abb22c) - Breaking, under 0.x: remove the `./register` entrypoint. Activate the plugin through its module in `modules` of `stars.config`, or through its `./plugin` factory where it has one.

  Every `@wolfstar/http-framework` peer range is now `^6.1.0 || ^7.0.0`. Framework 3 and 5 are no longer supported.

  If you build with the Stars CLI, list the module in `modules` or set `future.compatibilityVersion: 7`. Older compatibility versions import `<package>/register`, which no longer exists.

### Patch Changes

- Updated dependencies [[`34c9913`](https://github.com/wolfstar-project/plugins/commit/34c991389267f4b4a65849876b4c7df1e0abb22c)]:
  - @wolfstar/plugin-api@5.0.0

## 0.1.0

### Minor Changes

- [#336](https://github.com/wolfstar-project/plugins/pull/336) [`f4eda1a`](https://github.com/wolfstar-project/plugins/commit/f4eda1a2ec11b8d63e605e8e7125912f5b99cafd) - Add `@wolfstar/plugin-linked-roles`: Discord Linked Roles with typed metadata (`defineMetadata`, `linkedRoles`), `container.linkedRoles.deploy()` to publish the metadata fields, and a verification flow served by `@wolfstar/plugin-api` routes whose OAuth2 `state` is signed, bound to a cookie, single use and expiring. Thanks [@pullfrog](https://github.com/apps/pullfrog)!
