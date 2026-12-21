# plugin-gateway events (roadmap PR A) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Emit the gateway events of discord.js that `GatewayClient` lacks: `subscriptionCreate`,
`subscriptionUpdate`, `subscriptionDelete`, `applicationCommandPermissionsUpdate`, `voiceChannelEffectSend`,
`guildAvailable`, `guildUnavailable` and `debug`.

**Architecture:** Each event is an entry in `DispatchHandlers` or `MultiDispatchHandlers` (`src/util/dispatch.ts`),
a key in `GatewayEventMap` and a member of `GatewayEvents` (`src/util/events.ts`). A handler that reads a previous
state in `before` gets a `DispatchStateCodecs` entry (`src/util/dispatchState.ts`). `debug` is forwarded in the
`GatewayClient` constructor.

**Tech Stack:** TypeScript, vitest, `discord-api-types` 0.38.63, `@discordjs/ws`, `@discordjs/rest`.

**Spec:** `docs/superpowers/specs/2026-12-21-discordjs-gap-roadmap-design.md` (group A). Tracking issue #354.

## Global Constraints

- No existing event changes its name, arguments or emission. New events are added beside them.
- `plugin-cache` already writes `subscriptions` and `applicationCommandPermissions` on these dispatches. The only
  `plugin-cache` change is the fix found in Task 4.
- Every test runs through the `cacheModes` fixture (`none`, `partial`, `full`, `collection`) where a cache read is
  involved.
- A `feat(plugin-gateway)` minor changeset. README events table lists every new event.

## Decisions made in this plan (not in the spec)

- **`warn` and `invalidated` are dropped from PR A.** discord.js `main` never emits `invalidated`, and emits `warn`
  only from `ShardClientUtil` and one typing edge case. Nothing in `plugin-gateway` would emit them. Issue #354 is
  updated to say so.
- **`voiceChannelEffectSend` is emitted when the guild is not cached**, with `guild` set to `null`. discord.js drops
  the event in that case. This follows how every other event of this package treats an uncached relation.
- **`debug` forwards the gateway output only.** `client.rest` is the framework's shared `container.rest`: a listener
  per `GatewayClient` would pile up on it. REST debug output stays with the framework.
- **`plugin-cache` writes a created guild as available.** Discord may omit `unavailable` from `GUILD_CREATE`. The
  structure caches merge upserts, so a guild `READY` listed as unavailable kept `available === false`. Found while
  writing Task 4; fixed with a `plugin-cache` patch changeset.
- **`guildAvailable` fires at startup** for each guild `READY` listed as unavailable, as in discord.js, because
  `READY` writes those guilds as unavailable and their `GUILD_CREATE` makes them available.

## Review Focus

1. `GUILD_CREATE` for a guild never cached (bot joins a guild): `guildCreate` only, no `guildAvailable`.
2. `GUILD_DELETE` with `unavailable: true` for a guild that is not cached: `guildDelete` only, no
   `guildUnavailable`, no throw.
3. `SUBSCRIPTION_UPDATE` with no cache: `oldSubscription` is `null`, no throw.
4. A worker that replays a forwarded `GUILD_CREATE` (`replayDispatch`) gets the same `guildAvailable` as the gateway
   process: the `before` state survives `serializeDispatchState` and `reviveDispatchState`.
5. `VOICE_CHANNEL_EFFECT_SEND` without `emoji`, `animation_*` or `sound_*`: the getters return `null`.

---

### Task 1: Subscription events

**Files:**

- Modify: `src/util/events.ts`, `src/util/dispatch.ts`, `src/util/dispatchState.ts`
- Test: `tests/monetization.test.ts`, `tests/gateway-events.test.ts` (`eventMapKeys`)

**Interfaces:**

- Produces: events `subscriptionCreate: [subscription: Subscription]`,
  `subscriptionUpdate: [oldSubscription: Subscription | null, newSubscription: Subscription]`,
  `subscriptionDelete: [subscription: Subscription]`; members `GatewayEvents.SubscriptionCreate`,
  `SubscriptionUpdate`, `SubscriptionDelete`.

- [x] **Step 1: Write the failing test** `subscription events with %s cache` in `tests/monetization.test.ts`,
      `describe.each` over `cacheModes`: dispatch create, update (`status` changed), delete; assert the event order, that
      each argument is a `Subscription` with the dispatched `id`, and that `oldSubscription` holds the created status in
      `full` mode and is `null` in `none`, `partial` and `collection` modes.
- [x] **Step 2: Run** `pnpm vitest run packages/plugin-gateway/tests/monetization.test.ts -t subscription`. Expected:
      FAIL, no event emitted.
- [x] **Step 3: Implement.** Build each subscription with `bindClient(new Subscription(data), client)`. `before` of
      `SUBSCRIPTION_UPDATE` reads the raw entry from `client.cache?.subscriptions` (the `plugin-cache` store; the
      `SubscriptionManager` has no cache) and builds a `Subscription` from it. Add a `DispatchStateCodecs` entry for
      `SubscriptionUpdate`: serialize with `toJSON()`, revive with `new Subscription(state)` bound to the client. Add the
      three keys to `eventMapKeys`.
- [x] **Step 4: Run** the monetization, `gateway-events` and `dispatch-state` tests. Expected: PASS.
- [x] **Step 5: Commit** `feat(plugin-gateway): emit the subscription events`.

### Task 2: `applicationCommandPermissionsUpdate`

**Files:**

- Modify: `src/util/events.ts`, `src/util/dispatch.ts`
- Test: `tests/application-commands.test.ts`, `tests/gateway-events.test.ts`

**Interfaces:**

- Produces: `export interface ApplicationCommandPermissionsUpdateData { permissions:
  APIApplicationCommandPermission[]; id: string; guildId: string; applicationId: string }` in `src/util/events.ts`;
  event `applicationCommandPermissionsUpdate: [data: ApplicationCommandPermissionsUpdateData]`; member
  `GatewayEvents.ApplicationCommandPermissionsUpdate`. Same shape as discord.js.

- [x] **Step 1: Write the failing test**: dispatch `APPLICATION_COMMAND_PERMISSIONS_UPDATE`; assert the event receives
      `{ permissions, id, guildId, applicationId }` from the payload, and that `command.permissions.fetch` for that
      command then reads the cache without an API call in `full` mode.
- [x] **Step 2: Run** it. Expected: FAIL.
- [x] **Step 3: Implement** the `DispatchHandlers` entry, no `before`.
- [x] **Step 4: Run** it. Expected: PASS.
- [x] **Step 5: Commit** `feat(plugin-gateway): emit applicationCommandPermissionsUpdate`.

### Task 3: `VoiceChannelEffect` and `voiceChannelEffectSend`

**Files:**

- Create: `src/structures/voice/VoiceChannelEffect.ts`
- Modify: `src/structures/voice/index.ts`, `src/util/events.ts`, `src/util/dispatch.ts`
- Test: `tests/voice-presence.test.ts`, `tests/gateway-events.test.ts`

**Interfaces:**

- Produces: `class VoiceChannelEffect extends Structure<GatewayVoiceChannelEffectSendDispatchData>` with getters
  `channelId: string`, `guildId: string`, `userId: string`, `emoji: Emoji | null`,
  `animationType: VoiceChannelEffectSendAnimationType | null`, `animationId: number | null`,
  `soundId: string | number | null`, `soundVolume: number | null`, `channel: AnyChannel | null` and
  `guild: Guild | null` (both lazy cache relations, as in `Typing`). Event
  `voiceChannelEffectSend: [effect: VoiceChannelEffect]`, member `GatewayEvents.VoiceChannelEffectSend`.

- [x] **Step 1: Write the failing tests**: a full payload gives the values above; a payload with only the IDs gives
      `null` for the five optional getters (Review Focus 5); with an uncached guild the event still fires and `guild` is
      `null`.
- [x] **Step 2: Run** them. Expected: FAIL.
- [x] **Step 3: Implement** the structure, export it, and the `DispatchHandlers` entry.
- [x] **Step 4: Run** them. Expected: PASS.
- [x] **Step 5: Commit** `feat(plugin-gateway): emit voiceChannelEffectSend`.

### Task 4: `guildAvailable` and `guildUnavailable`

**Files:**

- Modify: `src/util/events.ts`, `src/util/dispatch.ts` (move `GuildCreate` and `GuildDelete` from `DispatchHandlers`
  to `MultiDispatchHandlers`), `src/util/dispatchState.ts`
- Test: `tests/guild-events.test.ts`, `tests/dispatch-state.test.ts`, `tests/gateway-events.test.ts`

**Interfaces:**

- Produces: events `guildAvailable: [guild: Guild]`, `guildUnavailable: [guild: Guild]`; members
  `GatewayEvents.GuildAvailable`, `GuildUnavailable`.

- [x] **Step 1: Write the failing tests** over `cacheModes`:
  - `READY` listing a guild, then its `GUILD_CREATE`: `guildCreate` then `guildAvailable`, both with that guild,
    except in `none` mode (`guildCreate` only).
  - `GUILD_CREATE` for a guild never cached: `guildCreate` only (Review Focus 1).
  - Cached guild, then `GUILD_DELETE` with `unavailable: true`: `guildDelete` then `guildUnavailable`, whose guild has
    `available === false`.
  - `GUILD_DELETE` with `unavailable: true` for an uncached guild: `guildDelete` only (Review Focus 2).
  - In `dispatch-state.test.ts`: the `GUILD_CREATE` state survives serialize and revive (Review Focus 4).
- [x] **Step 2: Run** them. Expected: FAIL.
- [x] **Step 3: Implement.** `GuildCreate` `before` returns whether the cached guild is unavailable (`true`), else
      `false`, read with `peekCache(client.guilds.cache, id)` so it costs no relation reads. Its codec passes the boolean
      through. `emit` lists `[GuildCreate, guild]`, then `[GuildAvailable, guild]` when `before` was `true`. `GuildDelete`
      keeps its `before` and codec; `emit` lists `[GuildDelete, previous ?? null, data]`, then, when `data.unavailable`
      and the guild is cached after the write, `[GuildUnavailable, guild]`. The `clientReady` bookkeeping in
      `GatewayClient#handleDispatch` stays as is.
- [x] **Step 4: Run** the whole package suite: `pnpm vitest run packages/plugin-gateway`. Expected: PASS, including
      `client-ready.test.ts` and `ready-resume.test.ts`.
- [x] **Step 5: Commit** `feat(plugin-gateway): emit guildAvailable and guildUnavailable`.

### Task 5: `debug`

**Files:**

- Modify: `src/util/events.ts`, `src/GatewayClient.ts`
- Test: `tests/GatewayClient.test.ts`, `tests/gateway-events.test.ts`

**Interfaces:**

- Produces: event `debug: [message: string]`, member `GatewayEvents.Debug`. Gateway output only, see the decisions.

- [x] **Step 1: Write the failing test**: emitting `WebSocketShardEvents.Debug` on `client.gateway` with `("hello", 0)`
      emits `debug` with `"[Gateway] [Shard 0] hello"`.
- [x] **Step 2: Run** it. Expected: FAIL.
- [x] **Step 3: Implement**: the existing `WebSocketShardEvents.Debug` listener also emits `debug`.
- [x] **Step 4: Run** it. Expected: PASS.
- [x] **Step 5: Commit** `feat(plugin-gateway): emit debug`.

### Task 6: Docs, changeset, quality gates

- [x] **Step 1:** Add the new events to the README events table, one row per argument shape, and a line on
      `guildAvailable` at startup.
- [x] **Step 2:** Add `.changeset/plugin-gateway-events.md` (`"@wolfstar/plugin-gateway": minor`) and
      `.changeset/guild-create-available.md` (`"@wolfstar/plugin-cache": patch`).
- [x] **Step 3:** Run `pnpm lint`, `pnpm build`, `pnpm typecheck`, `pnpm test`, `pnpm exec knip`. Expected: all pass.
- [x] **Step 4:** Update the group A line of issue #354 (drop `warn` and `invalidated`, with the reason).
- [x] **Step 5: Commit** `docs(plugin-gateway): document the new events`.
