# `@wolfstar/plugin-linked-roles` design

Date: 2026-12-15

Issue: [#310](https://github.com/wolfstar-project/plugins/issues/310)

## Goal

Add `@wolfstar/plugin-linked-roles`: Discord Linked Roles for a bot built on `@wolfstar/http-framework`. It publishes
the application's role connection metadata and runs the OAuth2 flow that stores a user's values on their profile.

It is the third package built on `definePlugin` and `defineModule`, after `plugin-scheduled-tasks` and
`plugin-opentelemetry`.

## Reference and what differs from it

The Carbon implementation has three routes: a deploy route guarded by a secret, a verify redirect, and an OAuth
callback. The callback checks no `state` and turns a missing `code` into the string `"null"`. This package keeps the
three-route shape and changes:

- the `state` is signed, bound to a cookie, single use and short lived, and the callback refuses anything else before
  it calls Discord;
- a missing or empty `code` is a 400 with no side effect;
- the metadata and the checkers are typed against each other, and the values are validated before the `PUT`.

## Decisions

1. **Routes depend on `@wolfstar/plugin-api`.** The framework has no HTTP surface for arbitrary paths, and `plugin-api`
   provides `Route` pieces. It is a required peer, and the routes are loaded into its `routes` store from `preLoad`,
   which runs after every plugin's `postInitialization`, so the registration order does not matter. Without the store
   the plugin throws an error naming `plugin-api`.
2. **Credentials.** `clientSecret`, `stateSecret`, `baseUrl` and `deploySecret` belong to the plugin, with environment
   variable fallbacks (`DISCORD_CLIENT_SECRET`, `LINKED_ROLES_STATE_SECRET`, `LINKED_ROLES_BASE_URL`,
   `LINKED_ROLES_DEPLOY_SECRET`), because module options are written into the build and must not hold secrets. The
   application ID defaults to the client's, and the bot token to `ClientOptions.discordToken` or `DISCORD_TOKEN`.
   `baseUrl` includes the `plugin-api` prefix.
3. **State.** A stateless HMAC-SHA256 signature over `nonce.issuedAt`, compared in constant time, plus a copy in an
   `HttpOnly; SameSite=Lax` cookie (`Secure` for an HTTPS base URL) that is cleared by the callback. Expiry defaults to
   10 minutes. A verified nonce is remembered in memory until it would expire, so a replay is refused on that process.
   No Redis dependency; a pluggable store can come later. The cookie is written by hand, since `plugin-api`'s
   `CookieStore` has no `SameSite`.
4. **Deploy.** `container.linkedRoles.deploy()` is the main API. `POST /linked-roles/deploy` exists only when a
   `deploySecret` is set, and takes it as a bearer token, compared through SHA-256 digests in constant time.

## Typed metadata

`defineMetadata([...])` keeps keys and types literal. `MetadataCheckers<M>` maps every key to a function returning the
value type of its `MetadataType` (`boolean`, safe integer as `number`, ISO 8601 `string`), so a missing checker does not
compile. `linkedRoles()` is the typed entry; the plugin's default export takes loose checkers for options coming from
`stars.config`, where `defineCheckers` gives the same typing for `ClientOptions.linkedRoles`. Values are checked again at
runtime. Limits: at most 5 definitions and keys of `[a-z0-9_]{1,50}` throw; `name` (100) and `description` (200) are cut.

## Security

Tokens, codes and secrets are not logged and not stored; the refresh token is dropped. Errors carry the HTTP status and
Discord error code, never a body. Responses to the browser carry no detail of the cause.

## Out of scope

A persistent state or token store, refresh tokens, and a gateway or `plugin-cache` integration.

## Activation

`index.ts` exports the module as the default export (like `plugin-scheduled-tasks`), and `./plugin` is the factory.
There is no `./register`: the package only supports `@wolfstar/http-framework` 6.1 and later (6 and 7), which have
`definePlugin`, so the legacy `Client.plugins.register*Hook` path is not needed.
