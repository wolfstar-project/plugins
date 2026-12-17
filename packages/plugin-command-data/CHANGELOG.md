# @wolfstar/plugin-command-data

## 0.1.0

### Minor Changes

- [#338](https://github.com/wolfstar-project/plugins/pull/338) [`df71024`](https://github.com/wolfstar-project/plugins/commit/df71024873f9686d56f13d26f303fe76cf22aa14) - Add `@wolfstar/plugin-command-data`, an opt-in, read-only plugin that exposes the local registration payloads (`GET /commands`) and the deployed global commands (`GET /commands/deployed`) on the `@wolfstar/plugin-api` server. Authentication is required: a bearer token, a function, or an explicit `auth: false`. Thanks [@pullfrog](https://github.com/apps/pullfrog)!
