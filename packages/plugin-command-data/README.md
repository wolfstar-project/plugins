<div align="center">

<h1><a href="https://wolfstar.rocks"><img src="https://cdn.wolfstar.rocks/logos/plugins/plugin-command-data.svg" width="40" height="40" alt="WolfStar" align="top"></a> @wolfstar/plugin-command-data</h1>

**Read the local and deployed application commands of a running bot over HTTP.**

[![version](https://npmx.dev/api/registry/badge/version/@wolfstar/plugin-command-data)](https://npmx.dev/package/@wolfstar/plugin-command-data)
[![downloads](https://npmx.dev/api/registry/badge/downloads/@wolfstar/plugin-command-data)](https://npmx.dev/package/@wolfstar/plugin-command-data)
[![license](https://img.shields.io/github/license/wolfstar-project/plugins?style=flat-square&color=informational)](https://github.com/wolfstar-project/plugins/blob/main/LICENSE)

</div>

## Description

A plugin for [`@wolfstar/http-framework`](https://www.npmjs.com/package/@wolfstar/http-framework)
that gives a dashboard or a deployment service an HTTP interface to the bot's application commands,
on the server of [`@wolfstar/plugin-api`](../plugin-api). It is read-only, authenticated by default
and opt-in: nothing is mounted until you add the plugin.

| Route                    | Answers with                                                                            | Calls Discord |
| ------------------------ | --------------------------------------------------------------------------------------- | ------------- |
| `GET /commands`          | The registration payloads, `applicationCommandRegistry.toJSON()`                        | No            |
| `GET /commands/deployed` | The global commands Discord currently has, `applicationCommandRegistry.fetchDeployed()` | Yes (cached)  |

Both paths sit under the `prefix` of the API server. It requires `@wolfstar/http-framework` 6.4.0 or
later and `@wolfstar/plugin-api` 4.

## Build tools

`tsdown` ✅, `vite` ✅, Nitro (`vite-nitro`, `node-server` preset) ✅. Nitro needs `@wolfstar/http-framework` 7.3 or later.

## Installation

```bash
pnpm add @wolfstar/plugin-command-data @wolfstar/plugin-api
```

## Usage

The plugin loads its routes into the route store that the API plugin creates, so list it **after**
the API plugin. `auth` is required: without it the plugin throws when the client is created.

```ts
import { Client } from "@wolfstar/http-framework";
import apiPlugin from "@wolfstar/plugin-api/plugin";
import { commandData } from "@wolfstar/plugin-command-data";

const client = new Client({
  plugins: [apiPlugin(), commandData({ auth: process.env.COMMAND_DATA_TOKEN! })],
});
```

With the `stars` CLI, list both modules and write the options under the `commandData` key (needs
`@wolfstar/kit` 0.2 or later). Options written in `stars.config` end up in the build output, so
they have to be JSON: use the factory above to keep the token in the environment or to pass a
function.

```ts
// stars.config.ts
export default defineConfig({
  modules: ["@wolfstar/plugin-api/module", "@wolfstar/plugin-command-data/module"],
  // Written into the build output: only for a token that is safe there, otherwise use the factory above.
  commandData: { auth: "a-long-random-token" },
});
```

`@wolfstar/plugin-command-data/register` exists for the CLI and does nothing.

| Option             | Default       | Description                                                                             |
| ------------------ | ------------- | --------------------------------------------------------------------------------------- |
| `auth`             |               | **Required.** A bearer token, a function `(request) => boolean`, or `false`. See below. |
| `route`            | `"/commands"` | The path of the local view; the deployed one is `<route>/deployed`.                     |
| `deployedCacheTtl` | `30000`       | How long, in milliseconds, a read of the deployed commands is reused. `0` never reuses. |

## Authentication

Requests are checked **before** the registry or Discord is touched, on both routes.

- A `string` is a static bearer token: send `Authorization: Bearer <token>`. It is compared in
  constant time.
- A function receives the `ApiRequest` and returns whether it may read the data, for example to
  verify a session or a signed token.
- `false` turns authentication off and logs a warning at startup. Only use it behind something that
  already authenticates.

| Status | When                                                                                                 |
| ------ | ---------------------------------------------------------------------------------------------------- |
| `401`  | The `Authorization` header is missing or is not `Bearer <token>`. `WWW-Authenticate: Bearer` is set. |
| `403`  | The token is wrong, or the function returned `false`.                                                |
| `500`  | The function threw. It fails closed: no data is sent, and the error is logged, not returned.         |
| `405`  | Any method other than `GET`.                                                                         |

## Freshness and errors

The local view is built from the commands loaded in the running process, so it is as fresh as the
process. It includes guild-restricted commands, which `GET /commands/deployed` does not: that route
reads the **global** commands only.

The deployed view is read from Discord and kept for `deployedCacheTtl` milliseconds, so a dashboard
that polls does not spend the bot's rate limit. Requests made while a read is in flight share it,
even with a ttl of `0`. Every response has `Cache-Control: no-store`; the deployed one also has
`X-Fetched-At`, the ISO 8601 time Discord was read, which stays the same while a cached read is
reused. A failed read is never cached, so the next request tries again.

| Status | When                                                                                                                                                                       |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `429`  | Discord is rate limiting the bot. `Retry-After` is the number of seconds to wait.                                                                                          |
| `502`  | Any other failure of the REST call (bad token, Discord down, network). The body is a fixed message; the error is logged with `container.logger`, never sent to the client. |
