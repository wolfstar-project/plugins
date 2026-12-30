# discord.js gap roadmap for `plugin-gateway` — design

Date: 2026-12-21
Package: `@wolfstar/plugin-gateway` (plus `@wolfstar/plugin-cache` where a new entity or codec is needed)
Status: **draft, awaiting review**.
Tracking issue: #354.

This spec lists what `plugin-gateway` still lacks against discord.js `main`, and splits the work into pull requests.
It follows `2026-10-06-manager-parity-roadmap-design.md`, which covered the managers of issue #216. This spec covers
the rest: gateway events, structures, components, permission getters, client methods and sweepers. Each PR below still
gets its own implementation plan.

## Why

A bot that moves from discord.js to `plugin-gateway` must find the same events and members. Each gap below is a place
where that move fails today. Discord also shipped new API surface in December 2026 (collapsible and overflow menu
components, the color picker, invite target users) that discord.js already supports.

## How the comparison was made

- Reference: `discordjs/discord.js` at commit `5c480b2` (2026-12-19), package `packages/discord.js`.
- Pull requests: the open list and the last 60 merged pull requests of `discordjs/discord.js`, read on 2026-12-21.
- Method: a file, member and event name scan of `packages/discord.js/src` against `packages/plugin-gateway/src`, then a
  second scan against `packages/structures/src`, because many plugin structures inherit from `@discordjs/structures`.
- Limit: the scan matches names. It does not compare behavior. Every item marked **verify** needs a read of both
  sources in its implementation plan before work starts.
- Limit: `node_modules` was not installed in the worktree, so the installed `discord-api-types` was not read. The lock
  file pins `0.38.63`, the same range discord.js `main` uses.

## Goals

- Emit every gateway event that discord.js emits and that a bot can receive.
- Give every structure the members discord.js gives it, where the pluggable cache allows it.
- Follow the open discord.js pull requests that add API surface, so new work is ported once.

## Non-goals

- Interaction structures, option resolvers and builders. `@wolfstar/http-framework` and `@discordjs/builders` own them.
- `ShardingManager`, `Shard`, `ShardClientUtil`. `@wolfstar/plugin-sharder` owns sharding.
- `ClientVoiceManager` and `Guild#voiceAdapterCreator`. `@wolfstar/plugin-voice` owns the voice adapter.
- Signature parity of the cache API. Reads that need the cache stay `Awaitable`, as in the earlier specs.
- `Client#login`, `incrementMaxListeners`, `decrementMaxListeners`. `GatewayClient#connect` and `start` replace them.

## Anti-goals

- A synchronous getter that reads an asynchronous cache and returns a wrong value. A getter that cannot be correct
  becomes a `CacheRead<T>` or a `fetch*` method.
- A port of an open discord.js pull request before it merges. Its shape can still change.

## Confirmed gaps

### Gateway events

| discord.js event                                                 | Dispatch                                 | State in `plugin-gateway`                                                           |
| ---------------------------------------------------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------- |
| `subscriptionCreate`, `subscriptionUpdate`, `subscriptionDelete` | `SUBSCRIPTION_*`                         | No handler. The manager roadmap (PR 5) promised them to keep the cache fresh.       |
| `applicationCommandPermissionsUpdate`                            | `APPLICATION_COMMAND_PERMISSIONS_UPDATE` | No handler. The manager roadmap (PR 4) listed it as a check.                        |
| `voiceChannelEffectSend`                                         | `VOICE_CHANNEL_EFFECT_SEND`              | No handler and no `VoiceChannelEffect` structure.                                   |
| `guildAvailable`, `guildUnavailable`                             | `GUILD_CREATE`, `GUILD_DELETE`           | Not emitted. **Verify** how `guildCreate` and `guildDelete` report an outage today. |
| `guildMemberAvailable`                                           | `GUILD_MEMBER_ADD` and chunks            | Not emitted. **Verify** that partial members exist as a concept here.               |
| `debug`, `warn`, `invalidated`                                   | none                                     | Not emitted. `shardClose`, `shardError`, `shardReady`, `shardResume` exist.         |

The other 71 dispatch handlers of discord.js have a matching `GatewayDispatchEvents` entry in the plugin. The role
events exist under the names `guildRoleCreate`, `guildRoleUpdate`, `guildRoleDelete`; discord.js names them
`roleCreate`, `roleUpdate`, `roleDelete`.

### Components

Absent from the plugin, and not handled by `util/components.ts`:

- `CollapsibleComponent`, `CollapsibleItem` (discord.js #11745).
- `OverflowMenuComponent`, `OverflowMenuGroup`, `MenuActionItemComponent` (discord.js #11722).
- The color picker (discord.js #11747).
- `ThumbnailComponent#size` (discord.js #11746).

`packages/structures` on discord.js `main` has bases for the collapsible and overflow menu components. The plugin pins
`@discordjs/structures` to the build `1.0.0-pr-11602.1789066132-275cd4b42`. **Verify** that this build has those
bases. If it does not, the PR bumps the pin first.

**Verify** (name scan was not conclusive): `FileComponent#name` and `size` (#11793), `ButtonComponent#skuId` (#11792),
`Embed#audio` (#11791).

### Permission getters and channel type guards

Absent from the plugin and from `@discordjs/structures`:

- `GuildChannel`: `viewable`, `overwritesFor()`, `memberPermissions()`, `rolePermissions()`.
- Voice channels: `joinable`, `speakable`.
- Threads: `joinable`, `viewable`, `sendable`, `unarchivable`.
- `BaseChannel#isSendable()`. The other guards (`isTextBased`, `isDMBased`, `isVoiceBased`, `isThreadOnly`) come from
  `@discordjs/structures`.

Present today: `deletable`, `editable`, `manageable`, `permissionsLocked`, `permissionsFor`, `permissionsIn`.

### Invites

- `GuildInvite#fetchTargetUsers()`, `updateTargetUsers()`, `fetchTargetUsersJobStatus()` and the same three methods on
  `GuildInviteManager`.
- `InviteRole` (the `roles` of an invite) and `InviteFlagsBitField`.
- discord.js #11733 (open) adds single and bulk invite target user endpoints to `@discordjs/core`. The plugin calls
  REST through `@discordjs/core`, so this PR waits for that merge or uses raw routes.

### Application

- `ActivityInstance`, `ActivityLocation` and `ClientApplication#fetchActivityInstance()`.
- `Application#termsOfServiceURL`, `privacyPolicyURL`, `rpcOrigins`, `verifyKey`.
- `ClientApplication#approximateUserAuthorizationCount`.
- `IntegrationApplication` (the application of an `Integration`).

### Single members

| Structure                     | Missing member                                                         |
| ----------------------------- | ---------------------------------------------------------------------- |
| `Guild`                       | `vanityURLUses`                                                        |
| `GuildScheduledEvent`         | `createInviteURL()`, `setImage()`                                      |
| `GuildAuditLogsEntry`         | `isAction()`                                                           |
| `Message`                     | `actor` (#11778), `groupActivityApplication`                           |
| `MessageReaction` add details | the message author ID (#11790)                                         |
| `Webhook`                     | `isUserCreated()`                                                      |
| `DMChannel`                   | `recipientIds`                                                         |
| Threads                       | `archivedAt`, `guildMembers`                                           |
| `GuildPreview`                | `GuildPreviewEmoji` for its emojis                                     |
| `ThreadMember`                | `ThreadMemberFlagsBitField`                                            |
| `GatewayClient`               | `uptime`, `generateInvite()`, `fetchGuildPreview()`, `deleteWebhook()` |

**Verify**: the December presence work (#11794 `vr` client status, #11795 activity fields, #11796 assets in
`Activity#equals`) and `GuildMember` voice mute and deaf outside voice (#11783). Most presence fields come from
`@discordjs/structures`; the plugin overrides `equals`.

### Sweepers

Present: 13 `sweep*` methods and `outdatedThreadSweepFilter`. Missing:

- `sweepApplicationCommands`, `sweepEntitlements`, `sweepReactions`.
- Static filters `archivedThreadSweepFilter`, `expiredInviteSweepFilter`, `outdatedMessageSweepFilter`.

### Collectors

`Collector`, `MessageCollector`, `ReactionCollector`, and the helpers `awaitMessages`, `createMessageCollector`,
`awaitReactions`, `createReactionCollector` do not exist. Issue #216 puts interaction collectors out of scope. Message
and reaction collectors run on gateway events, so they are in scope (maintainer decision, 2026-12-21).

### Left from issue #159

- A sorted `position` for channels and roles.
- A sort of cached channels and roles without a refetch.
- `setPositions` with `relative` entries.
- `transformResolved` for `messages` and `attachments`.

## Open discord.js pull requests to follow

Not ported until merged. Each one has a line in the tracking issue #354.

| PR                     | Subject                                                                    | Effect here                                                                                              |
| ---------------------- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| #11784                 | guild and channel permission endpoints                                     | new manager methods                                                                                      |
| #11785, #11786, #11787 | audit log: position updates, integration type, quarantine and voice status | `GuildAuditLogsEntry`                                                                                    |
| #11765 (draft)         | integration events on `Client`                                             | the plugin already emits `integrationCreate`, `integrationUpdate`, `integrationDelete`; compare payloads |
| #11738                 | thread permission getters fix                                              | port the fixed logic in PR C                                                                             |
| #11694                 | asynchronous sweep filters                                                 | the plugin stores are asynchronous already; compare the API in PR F                                      |
| #11582                 | `flags_new` on `ClientApplication` (breaking)                              | `ClientApplication#flags`                                                                                |
| #11480                 | more attachment and embed fields                                           | `Attachment`, `Embed`                                                                                    |
| #11500 (draft)         | `Message#threadable`                                                       | already present in the plugin                                                                            |

## Approaches

1. **One PR per gap group, ordered by user impact (chosen).** Each PR is small, has its own tests and changeset, and
   can ship alone. It matches the manager roadmap. The cost is seven or eight PRs.
2. **One PR per discord.js source file.** Easy to track against upstream. It splits related work (an event and its
   structure) and gives about thirty PRs.
3. **One large parity PR.** One review, but too large to review well, and one blocked item blocks all of it.

Approach 1 is chosen because review time is the limit, and events fix the most visible failures first.

## Pull requests

| PR  | Scope                                                                                                                                                                                    | Depends on                           | `plugin-cache` change                                                   |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ | ----------------------------------------------------------------------- |
| A   | Events: `subscription*`, `applicationCommandPermissionsUpdate`, `voiceChannelEffectSend` with `VoiceChannelEffect`, `guildAvailable`, `guildUnavailable`, `debug`, `warn`, `invalidated` | none                                 | `DispatchStateCodecs` entries for subscriptions and command permissions |
| B   | Components: collapsible, overflow menu, menu action item, color picker, thumbnail size, and the three **verify** items                                                                   | maybe a `@discordjs/structures` bump | none                                                                    |
| C   | Permission getters and `isSendable()`                                                                                                                                                    | none                                 | none                                                                    |
| D   | Single members and `GatewayClient` methods                                                                                                                                               | none                                 | none                                                                    |
| E   | Application: activity instance, application URLs and keys, `IntegrationApplication`                                                                                                      | none                                 | application entity fields                                               |
| F   | Sweepers: three methods and three filters                                                                                                                                                | none                                 | none                                                                    |
| G   | Invite target users, `InviteRole`, `InviteFlagsBitField`                                                                                                                                 | discord.js #11733                    | none                                                                    |
| H   | Message and reaction collectors                                                                                                                                                          | A is not required                    | none                                                                    |
| I   | Issue #159 position and `transformResolved` follow-ups                                                                                                                                   | none                                 | possibly a guild index                                                  |

```mermaid
flowchart LR
  A[A events] --> H[H collectors]
  B[B components]
  C[C permission getters]
  D[D single members]
  E[E application]
  F[F sweepers]
  U[discord.js #11733] --> G[G invite target users]
  I[I positions, issue 159]
```

Order: A, B, C, D, E, F, then G when its upstream merges, then H and I. A to F do not depend on each other and can be
worked in parallel worktrees.

## Decisions

- **Event names.** The role events keep the names `guildRoleCreate`, `guildRoleUpdate`, `guildRoleDelete`. A rename is
  a breaking change with no gain. The README says how they map to discord.js names.
- **Subscriptions and command permissions go through `plugin-cache`**, as the manager roadmap decided for every
  entity. A handler that emits a `before` value adds its `DispatchStateCodecs` entry.
- **`guildAvailable` and `guildUnavailable`** are emitted in addition to the current behavior. PR A does not remove or
  change an existing event.
- **`debug`, `warn`, `invalidated`** are forwarded from `@discordjs/ws` and from the dispatch queue. They carry a
  string, as in discord.js. `plugin-logger` is not a dependency.
- **Permission getters and the asynchronous cache.** `viewable`, `joinable`, `speakable`, `sendable` and
  `unarchivable` need the bot member and its roles. They follow the rule of `2026-10-02-sync-getters-design.md`: typed
  through `CacheRead<T>`, synchronous with a synchronous cache, a promise with an asynchronous store. This is my call;
  it copies what `manageable` and `deletable` do today.
- **Collectors read events, not the cache.** A collector subscribes to `GatewayClient` events and keeps its own
  `Collection`. In a sharded or brokered deployment it sees only the events of its own process. The README says so.
- **`Message#actor` and other new fields** read from the raw payload; they need no cache entity.

## Tests

Each PR adds `tests/*.test.ts` in `packages/plugin-gateway/tests`, run against a synchronous cache, the default
`CollectionCache` and an asynchronous store, as in #222. A PR that adds exports adds a `tests/types/*.ts` consumption
check. A PR that touches `plugin-cache` adds tests there. Event tests build a dispatch payload, send it through the
dispatch entry point, and assert the emitted arguments and the cache state.

## Release

Each PR refs #354 and adds a `feat(plugin-gateway)` changeset (minor). The last PR closes #354. A PR that touches
`plugin-cache` adds a `plugin-cache` changeset. No PR in this spec is a breaking change.

## Left to the builder

- The exact payload shape of each new event, taken from the discord.js handler of the same name.
- Whether PR D is one PR or two, if the member list grows after the **verify** reads.
- Whether PR I needs a spec of its own. The sorted `position` has real design choices (index in `plugin-cache`
  against `fetchPosition()`).
