<div align="center">

<h1><a href="https://wolfstar.rocks"><img src="https://cdn.wolfstar.rocks/logos/plugins/plugin-linked-roles.svg" width="40" height="40" alt="WolfStar" align="top"></a> @wolfstar/plugin-linked-roles</h1>

**Discord Linked Roles: typed metadata and a verified OAuth2 flow.**

[![version](https://npmx.dev/api/registry/badge/version/@wolfstar/plugin-linked-roles)](https://npmx.dev/package/@wolfstar/plugin-linked-roles)
[![downloads](https://npmx.dev/api/registry/badge/downloads/@wolfstar/plugin-linked-roles)](https://npmx.dev/package/@wolfstar/plugin-linked-roles)
[![license](https://img.shields.io/github/license/wolfstar-project/plugins?style=flat-square&color=informational)](https://github.com/wolfstar-project/plugins/blob/main/LICENSE)

</div>

## Description

A plugin for [`@wolfstar/http-framework`](https://www.npmjs.com/package/@wolfstar/http-framework)
that lets a guild give roles to the members whose account meets a condition of yours: a level, a
subscription, a date. The plugin:

- publishes the metadata fields of the application (`deploy()`),
- serves the Linked Roles Verification URL, which sends the user to Discord's consent screen,
- serves the OAuth2 redirect, which resolves the user, asks your **checkers** for their values and
  stores them on their Discord profile.

The routes are `Route` pieces of [`@wolfstar/plugin-api`](../plugin-api), which has to be registered
too. The OAuth2 `state` is signed, bound to a cookie of the browser that started the flow,
single use and short lived: a callback with a missing, forged, mismatched, expired or replayed
`state`, or without a `code`, is refused before anything is sent to Discord.

It requires `@wolfstar/http-framework` 6.1.0 or later.

## Build tools

`tsdown` ✅, `vite` ✅, Nitro (`vite-nitro`, `node-server` preset) ✅. Nitro needs `@wolfstar/http-framework` 7.3 or later.

## Installation

```bash
pnpm add @wolfstar/plugin-linked-roles @wolfstar/plugin-api @wolfstar/kit
```

## Setting up the application

1. Create an application in the [Discord developer portal](https://discord.com/developers/applications).
2. Under **OAuth2**, copy the client secret, and add `{baseUrl}/linked-roles/callback` to the redirects.
3. Under **General Information**, set the **Linked Roles Verification URL** to
   `{baseUrl}/linked-roles/verify-user`.
4. Run `container.linkedRoles.deploy()` once, and again whenever the metadata changes.

`baseUrl` is the public URL the API server is reachable at, **including its `prefix`**: with
`prefix: '/api'` on `https://bot.example.com`, it is `https://bot.example.com/api`. Discord only
accepts HTTPS redirects, except for `localhost`.

## Usage

```ts
import { Client } from "@wolfstar/http-framework";
import apiPlugin from "@wolfstar/plugin-api/plugin";
import { defineMetadata, linkedRoles, MetadataType } from "@wolfstar/plugin-linked-roles";

const metadata = defineMetadata([
  {
    key: "level",
    name: "Level",
    description: "Level at least",
    type: MetadataType.IntegerGreaterThanOrEqual,
  },
  { key: "premium", name: "Premium", description: "Is premium", type: MetadataType.BooleanEqual },
]);

const client = new Client({
  plugins: [
    apiPlugin({ prefix: "/api" }),
    linkedRoles({
      baseUrl: "https://bot.example.com/api",
      metadata,
      checkers: {
        level: async (userId) => (await getLevel(userId)) ?? 0, // number
        premium: async (userId) => await isPremium(userId), // boolean
      },
    }),
  ],
});
```

### Typed metadata

`defineMetadata` keeps the keys and types literal, so `checkers` has to cover **every key**, with the
type of its `MetadataType`: a `boolean` for `BooleanEqual` and `BooleanNotEqual`, a safe integer for
the `Integer*` types, and an ISO 8601 `string` for the `Datetime*` types. A missing checker or a
value of the wrong type does not compile. The values are checked again at runtime before they are
sent, and a value that does not fit its type fails the callback instead of being published.

Discord allows five fields. A `key` is 1 to 50 characters of `a-z`, `0-9` or `_`; one that does not
fit, a duplicate, or a sixth field throws when the client starts. A `name` is cut to 100 characters
and a `description` to 200.

### Options

| Option                                                         | Default                                            |
| -------------------------------------------------------------- | -------------------------------------------------- |
| `baseUrl`                                                      | `LINKED_ROLES_BASE_URL`                            |
| `clientSecret`                                                 | `DISCORD_CLIENT_SECRET`                            |
| `stateSecret`: at least 32 characters, shared by every process | `LINKED_ROLES_STATE_SECRET`                        |
| `stateTtl`: how long a verification may take, in milliseconds  | `600000`                                           |
| `deploySecret`: registers `POST /linked-roles/deploy` when set | `LINKED_ROLES_DEPLOY_SECRET`                       |
| `applicationId`                                                | the ID of the client                               |
| `botToken`                                                     | `ClientOptions.discordToken`, then `DISCORD_TOKEN` |
| `platformName`: the connection's name on the profile           | `"Linked Roles"`                                   |

Missing `baseUrl`, `clientSecret` or `stateSecret`, or a missing checker, stops the client at
start up. `ClientOptions.linkedRoles` is merged over the options given to the plugin.

### Publishing the metadata

`container.linkedRoles.deploy()` is the way to publish it, from a script or on start up. If you set a
`deploySecret`, `POST {baseUrl}/linked-roles/deploy` with `Authorization: Bearer <deploySecret>` does
the same over HTTP. The route does not exist without a secret.

### With the `stars` CLI

List the package in `modules` and write its options under the `linkedRoles` key (needs
`@wolfstar/kit` 0.2 or later). `@wolfstar/plugin-api` has to be listed too:

```ts
// stars.config.ts
import { defineConfig } from "@wolfstar/http-framework/config";
import type {} from "@wolfstar/plugin-linked-roles"; // types the `linkedRoles` key in `defineConfig`

export default defineConfig({
  modules: ["@wolfstar/plugin-api/module", "@wolfstar/plugin-linked-roles"],
  api: { prefix: "/api" },
  linkedRoles: {
    baseUrl: "https://bot.example.com/api",
    metadata: [{ key: "premium", name: "Premium", description: "Is premium", type: 7 }],
  },
});
```

Options written in `stars.config` end up in the built entry: they have to be JSON-serialisable and
**must not hold secrets**, so leave the secrets to the environment variables above. The checkers are
functions, so give them through `ClientOptions.linkedRoles`, typed with `defineCheckers`:

```ts
import { defineCheckers } from "@wolfstar/plugin-linked-roles";

const checkers = defineCheckers(metadata, { premium: (userId) => isPremium(userId) });
const client = new Client({ linkedRoles: { checkers } });
```

## Security notes

- Tokens, codes and secrets are never logged, and the access token only lives for the length of the
  callback: nothing is stored, and the refresh token is dropped.
- A failed Discord call is logged with its status and error code only.
- The replay protection remembers the verified states in memory, so it is per process. Across
  several processes, the cookie still ties a state to one browser, and the signature and the TTL
  still apply.
- Out of scope: a persistent state or token store, and refresh tokens.

## License

Apache-2.0
