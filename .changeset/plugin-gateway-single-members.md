---
"@wolfstar/plugin-gateway": minor
---

Add discord.js's single members. `GatewayClient` gets `uptime`, `generateInvite()`, `fetchGuildPreview()` and `deleteWebhook()`. `Guild#vanityURLUses`, `GuildScheduledEvent#createInviteURL()` and `setImage()`, `GuildAuditLogsEntry#isAction()`, `Message#actor` and `groupActivityApplication`, `Webhook#isUserCreated()`, `DMChannel#recipientIds` and thread `archivedAt` are new. `messageReactionAdd` details carry `messageAuthorId`.

Breaking: `ThreadMember#flags` is now a `ThreadMemberFlagsBitField`, not a number. `GuildPreview#emojis` are now `GuildPreviewEmoji`s, with the IDs of their roles and no actions, not `GuildEmoji`s.
