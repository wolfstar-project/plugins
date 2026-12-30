# @wolfstar/plugin-command-data

## 0.1.2

### Patch Changes

- [#351](https://github.com/wolfstar-project/plugins/pull/351) [`0421443`](https://github.com/wolfstar-project/plugins/commit/04214437367ce65b03fe4741ee547f72fb9c71aa) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!
- Updated dependencies [[`0421443`](https://github.com/wolfstar-project/plugins/commit/04214437367ce65b03fe4741ee547f72fb9c71aa)]:
  - @wolfstar/plugin-api@5.0.1

## 0.1.1

### Patch Changes

- [#346](https://github.com/wolfstar-project/plugins/pull/346) [`9369d98`](https://github.com/wolfstar-project/plugins/commit/9369d983c22ae93958670ec57675b24c075a9454) - fix: accept `@wolfstar/plugin-api` 5 as the peer, not 4. The package builds and tests against `plugin-api` 5, and the `^4.0.0` range made an install with the current `plugin-api` fail on the peer.

## 0.1.0

### Minor Changes

- [#338](https://github.com/wolfstar-project/plugins/pull/338) [`df71024`](https://github.com/wolfstar-project/plugins/commit/df71024873f9686d56f13d26f303fe76cf22aa14) - Add `@wolfstar/plugin-command-data`, an opt-in, read-only plugin that exposes the local registration payloads (`GET /commands`) and the deployed global commands (`GET /commands/deployed`) on the `@wolfstar/plugin-api` server. Authentication is required: a bearer token, a function, or an explicit `auth: false`. Thanks [@pullfrog](https://github.com/apps/pullfrog)!
