# `@wolfstar/plugin-command-data` design

Issue: [#313](https://github.com/wolfstar-project/plugins/issues/313).

## Goal

Give a dashboard or deployment service a read-only HTTP view of a running bot's application commands: the local
registration payloads and the global commands Discord has. Opt-in and authenticated by default.

## Decisions

- **A new package, not a `plugin-api` sub-export.** It keeps command-specific code out of the core server, nothing
  mounts unless the package is installed and listed, and it can have its own peer range: `fetchDeployed` first exists
  in `@wolfstar/http-framework` 6.4.0 (checked against the published 6.3.0 and 6.4.0 typings), while `plugin-api`
  accepts framework 3 to 7. `@wolfstar/plugin-api` is a peer dependency, so the routes extend the user's own server.
- **Two `Route` pieces**, loaded with `container.stores.loadPiece` like `plugin-api`'s built-in listeners, from a
  `definePlugin` `postInitialization` hook. They are classes made per plugin instance, since a piece cannot receive the
  plugin's options. The plugin has to come after the API plugin; it throws a descriptive error when the route store is
  missing.
- **Routes.** `GET <route>` is `applicationCommandRegistry.toJSON()` (no REST call) and `GET <route>/deployed` is
  `fetchDeployed()`. Bodies are the bare arrays, as in Carbon's `CommandDataPlugin`, so the local body is exactly the
  registration payloads. Freshness goes in the `X-Fetched-At` header.
- **Global commands only.** The issue asks for "deployed global commands"; a `?guildId=` query would widen the
  surface and is left out.
- **Auth is required.** `auth` is a bearer token, a function, or an explicit `false`; a missing option throws a
  `TypeError` from the factory. Tokens are SHA-256 hashed and compared with `timingSafeEqual`. 401 for a missing or
  malformed header, 403 for a wrong token or a function returning `false`. Auth runs before any registry or REST
  access. A throwing function fails closed through `plugin-api`'s route error listener (500, nothing leaked).
- **Freshness.** The deployed read is cached for `deployedCacheTtl` (default 30 s, `0` disables), concurrent reads
  share one in-flight request, failures are not cached. `Cache-Control: no-store` on every response.
- **Errors.** A rate limit becomes 429 with `Retry-After`; anything else is a 502 with a fixed message. The REST error
  is logged and never returned, since its message can carry the request URL and Discord's response. `@discordjs/rest`
  errors are recognised by shape, because the framework may resolve another copy of the package.
- **Activation.** `./plugin` (`definePlugin` factory), `./module` (`configKey: "commandData"`) and a no-op
  `./register`: the plugin needs an option and exposes bot data, so it is never activated just by being installed.
  Because `stars.config` options are written into the build, the token is better given through the factory.

## Out of scope

- Per-guild deployed commands, writing or syncing commands over HTTP, and any non-GET method.
