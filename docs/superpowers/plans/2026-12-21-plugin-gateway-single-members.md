# `plugin-gateway` single members (roadmap PR D) — plan

Spec: [`2026-12-21-discordjs-gap-roadmap-design.md`](../specs/2026-12-21-discordjs-gap-roadmap-design.md), group D.
Tracking issue: #354.

## Findings

- Every member of group D was missing. discord.js #11778 (`Message#actor`) and #11790 (`messageAuthorId`) are merged,
  so they are ported.
- `ThreadChannel#guildMembers` is left out. discord.js maps the cached thread members; a scoped cache here cannot list
  the members of one thread.
- `Guild#vanityURLUses` is not part of the guild payload. It lives on the instance, set by `fetchVanityData`, so it
  stays out of the data and the cache, like discord.js.
- `generateInvite` uses `DefaultRestOptions.api` of `@discordjs/rest`, as discord.js uses its `rest.api` option.

## Tasks

- [x] 1. Failing tests in `tests/single-members.test.ts`, and `messageAuthorId` in `tests/reactions.test.ts`.
- [x] 2. `GatewayClient`: `uptime`, `generateInvite`, `fetchGuildPreview`, `deleteWebhook`, with three error codes.
- [x] 3. `Guild#vanityURLUses`, `GuildScheduledEvent#createInviteURL` and `setImage`, `GuildAuditLogsEntry#isAction`.
- [x] 4. `Message#actor` and `groupActivityApplication`, `Webhook#isUserCreated`, `DMChannel#recipientIds`, thread
      `archivedAt`.
- [x] 5. `ThreadMemberFlagsBitField`, `GuildPreviewEmoji`.
- [x] 6. README, changeset, quality gates.

## Decisions

- `ThreadMember#flags` becomes a bitfield and `GuildPreview#emojis` become `GuildPreviewEmoji`s. Both break the type.
  The package is below 1.0.0, so a minor carries them, and the changeset says so.
- A preview emoji has role IDs and no actions: the bot may not be in the guild.
