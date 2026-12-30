# `plugin-gateway` channel permission getters (roadmap PR C) — plan

Spec: [`2026-12-21-discordjs-gap-roadmap-design.md`](../specs/2026-12-21-discordjs-gap-roadmap-design.md), group C.
Tracking issue: #354.

## Findings

- Guild channels had `permissionsFor` and `permissionsLocked`, but no `deletable` or `manageable`. The spec said they
  were present; they exist on members, messages, roles, emojis and invites only. This PR adds them to channels.
- The getters follow `2026-10-02-sync-getters-design.md`: typed `CacheRead<T>`, they throw `GuildUncachedMe` and the
  other cache miss codes, as `Message#deletable` does. They get no `fetch*` twin.
- The cache has no index of the voice states of a channel, so `joinable` cannot tell that a voice channel is full.
  discord.js then asks for `MoveMembers`. This package does not check it, and documents it.
- discord.js #11738 rewrites the thread getters. It is open, so this PR ports discord.js `main`, per the spec's
  anti-goal. Port it once it merges.

## Tasks

- [x] 1. Failing tests in `tests/channel-permission-getters.test.ts`, for both synchronous caches and an asynchronous
      store.
- [x] 2. `checkAdmin` on `computeGuildPermissions` and `computeChannelPermissions`; `cachedMePermissionsIn`.
- [x] 3. `ChannelPermissionMixin`: `viewable`, `manageable`, `deletable`, `overwritesFor`, `memberPermissions`,
      `rolePermissions`.
- [x] 4. `VoiceChannelMixin#joinable`, `VoiceChannel#speakable`, `BaseChannelMixin#isSendable`.
- [x] 5. `ThreadChannelMixin`: `viewable`, `manageable`, `editable`, `joinable`, `sendable`, `unarchivable`.
- [x] 6. README, changeset, quality gates.

## Decisions

- A thread whose membership is unknown (`joined === null`) counts as not joined.
- `memberPermissions` and `rolePermissions` take `checkAdmin` with no default, like discord.js. `permissionsFor` keeps
  applying it.
