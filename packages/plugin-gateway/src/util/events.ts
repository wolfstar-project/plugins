import type { Collection } from "@discordjs/collection";
import type {
  APIApplicationCommandPermission,
  GatewayChannelPinsUpdateDispatchData,
  GatewayDispatchPayload,
  GatewayGuildDeleteDispatchData,
  GatewayGuildIntegrationsUpdateDispatchData,
  GatewayIntegrationDeleteDispatchData,
  GatewayGuildMemberRemoveDispatchData,
  GatewayGuildMembersChunkDispatchData,
  GatewayGuildRoleDeleteDispatchData,
  GatewayInviteDeleteDispatchData,
  GatewayMessageDeleteBulkDispatchData,
  GatewayMessageDeleteDispatchData,
  GatewayMessageReactionRemoveAllDispatchData,
  ReactionType,
  GatewayGuildScheduledEventUserAddDispatchData,
  GatewayGuildScheduledEventUserRemoveDispatchData,
  GatewayGuildSoundboardSoundDeleteDispatchData,
  GatewayThreadDeleteDispatchData,
  GatewayThreadListSync,
  GatewayThreadMembersUpdateDispatchData,
  GatewayVoiceServerUpdateDispatchData,
  GatewayWebhooksUpdateDispatchData,
} from "discord-api-types/v10";
import type { CacheEntityName } from "@wolfstar/plugin-cache";
import type { GatewayClient } from "../GatewayClient.js";
import type { AnyChannel } from "../managers/ChannelManager.js";
import type { AnyThreadChannel } from "../managers/ThreadManager.js";
import type { AutoModerationActionExecution } from "../structures/automoderation/AutoModerationActionExecution.js";
import type { AutoModerationRule } from "../structures/automoderation/AutoModerationRule.js";
import type { Guild } from "../structures/guilds/Guild.js";
import type { GuildAuditLogsEntry } from "../structures/guilds/GuildAuditLogsEntry.js";
import type { GuildBan } from "../structures/guilds/GuildBan.js";
import type { GuildScheduledEvent } from "../structures/guilds/GuildScheduledEvent.js";
import type { Entitlement } from "../structures/monetization/Entitlement.js";
import type { Subscription } from "../structures/monetization/Subscription.js";
import type { Integration } from "../structures/guilds/Integration.js";
import type { SoundboardSound } from "../structures/soundboards/SoundboardSound.js";
import type { StageInstance } from "../structures/stageInstances/StageInstance.js";
import type { GuildEmoji } from "../structures/emojis/GuildEmoji.js";
import type { GuildInvite } from "../structures/invites/GuildInvite.js";
import type { GuildMember, PartialGuildMember } from "../structures/guilds/GuildMember.js";
import type { Message } from "../structures/messages/Message.js";
import type { MessageReaction } from "../structures/messages/MessageReaction.js";
import type { PollAnswer } from "../structures/polls/PollAnswer.js";
import type { Role } from "../structures/guilds/Role.js";
import type { Presence } from "../structures/presences/Presence.js";
import type { Sticker } from "../structures/stickers/Sticker.js";
import type { ThreadMember } from "../structures/channels/ThreadMember.js";
import type { Typing } from "../structures/channels/Typing.js";
import type { User } from "../structures/users/User.js";
import type { VoiceChannel } from "../structures/channels/VoiceChannel.js";
import type { VoiceChannelEffect } from "../structures/voice/VoiceChannelEffect.js";
import type { VoiceState } from "../structures/voice/VoiceState.js";
import type { SweepableEntityName } from "./Sweepers.js";

/**
 * Where a cache failure reported by the `cacheError` event happened.
 */
export interface CacheErrorContext {
  /**
   * The entity cache that failed.
   */
  entity: CacheEntityName;
  /**
   * The key of the entry, `null` for operations spanning the whole cache.
   */
  key: string | null;
  /**
   * The operation that failed.
   */
  operation:
    | "get"
    | "set"
    | "upsert"
    | "delete"
    | "has"
    | "clear"
    | "getSize"
    | "keys"
    | "entries"
    | "sweep";
}

/**
 * What a reaction event says besides the reaction and the user.
 */
/**
 * The details of a `messageReactionAdd` event, like discord.js's `MessageReactionAddEventDetails`.
 */
export interface MessageReactionAddEventDetails extends MessageReactionEventDetails {
  /**
   * The ID of the author of the message, `null` when Discord does not send it.
   */
  messageAuthorId: string | null;
}

export interface MessageReactionEventDetails {
  /**
   * The ID of the user who reacted, known even when the user is not.
   */
  userId: string;
  type: ReactionType;
  /**
   * Whether the reaction is a super reaction.
   */
  burst: boolean;
}

/**
 * The permissions of an application command after an update, carried by the `applicationCommandPermissionsUpdate`
 * event. The same shape as discord.js's event.
 */
export interface ApplicationCommandPermissionsUpdateData {
  /**
   * The permissions of the command, or of every command of the application when `id` is the application ID.
   */
  permissions: APIApplicationCommandPermission[];
  /**
   * The ID of the command, or of the application for its default permissions.
   */
  id: string;
  /**
   * The ID of the guild the permissions apply in.
   */
  guildId: string;
  /**
   * The ID of the application the command belongs to.
   */
  applicationId: string;
}

/**
 * The events a {@link GatewayClient} emits on top of the base `Client`'s ones, and their arguments.
 *
 * @remarks
 * Update events receive the previous state of the entity as read from the cache before the dispatch was applied, or
 * `null` when it was not cached. Delete events receive the cached entity (or `null`) alongside the raw dispatch data,
 * which always identifies the deleted entity.
 *
 * With the matching `Partials` enabled, uncached messages, users, members, thread members, scheduled events,
 * soundboard sounds, polls, and direct messages are partial structures (`partial` is `true`) instead of `null`.
 */
export interface GatewayEventMap {
  /**
   * Emitted for every gateway dispatch, before any processing, with the raw payload.
   */
  raw: [payload: GatewayDispatchPayload, shardId: number];
  /**
   * Emitted for every gateway dispatch once it has been written to the cache (right away without one), before the
   * matching event, with the raw payload. Unlike `raw`, a listener reading the cache sees the dispatch applied, which
   * is what forwarding it to other processes sharing the cache needs.
   *
   * @remarks
   * Not emitted for `INTERACTION_CREATE`, served by the HTTP endpoint, nor for a dispatch dropped because its cache
   * write failed with {@link GatewayClientOptions.cacheFailure} set to `"skip"`.
   *
   * Also emitted, with `s: 0` and no `raw` before it, for the `GUILD_DELETE` the client makes up for a cached guild a
   * `READY` no longer lists, see {@link GatewayClient.reconcileGuilds}.
   *
   * `state` is what the dispatch's handler read before the cache write, e.g. the cached message a `MESSAGE_UPDATE`
   * replaces, or `undefined`. It is what {@link GatewayClient.serializeDispatchState} serializes for other processes.
   */
  dispatch: [payload: GatewayDispatchPayload, shardId: number, state: unknown];
  /**
   * Emitted when a shard receives `READY`.
   */
  shardReady: [shardId: number, user: User];
  /**
   * Emitted once, when every shard this client manages has connected and every guild `READY` listed as initially
   * unavailable became available, or {@link GatewayClientOptions.waitGuildTimeout} elapsed, like discord.js's
   * `Client#clientReady` (`ready` before discord.js deprecated it).
   */
  clientReady: [client: GatewayClient];
  /**
   * Emitted when a shard resumes its session.
   */
  shardResume: [shardId: number];
  /**
   * Emitted when a shard's connection closes, it reconnects on its own unless the close code is fatal.
   */
  shardClose: [shardId: number, code: number];
  /**
   * Emitted when a shard runs into an error.
   */
  shardError: [error: Error, shardId: number];
  /**
   * Emitted for each debug message of the gateway, prefixed with the shard ID, like discord.js's `debug`. The client
   * also writes it to its logger at the debug level.
   */
  debug: [message: string];
  /**
   * Emitted when a manager's cache read or write fails, e.g. while Redis is unreachable. With the default
   * `cacheErrors: "miss"`, the manager then carries on as if the entry was not cached.
   */
  cacheError: [error: unknown, context: CacheErrorContext];
  /**
   * Emitted when a sweep of an entity's cache ran, with the amount of entries it evicted, see `Sweepers`.
   */
  cacheSweep: [entity: SweepableEntityName, swept: number];

  guildCreate: [guild: Guild];
  guildUpdate: [oldGuild: Guild | null, newGuild: Guild];
  /**
   * Emitted when the client leaves a guild, or when it becomes unavailable because of an outage, in which case
   * `data.unavailable` is `true`.
   */
  guildDelete: [guild: Guild | null, data: GatewayGuildDeleteDispatchData];
  /**
   * Emitted after `guildCreate` when a guild the cache held as unavailable becomes available: after an outage, and at
   * startup for each guild `READY` lists. It needs a cache, which remembers that the guild was unavailable.
   */
  guildAvailable: [guild: Guild];
  /**
   * Emitted after `guildDelete` when a cached guild becomes unavailable because of an outage (`data.unavailable`).
   */
  guildUnavailable: [guild: Guild];

  channelCreate: [channel: AnyChannel];
  channelUpdate: [oldChannel: AnyChannel | null, newChannel: AnyChannel];
  channelDelete: [channel: AnyChannel];
  /**
   * Emitted when a message is pinned or unpinned; `data.last_pin_timestamp` is the time of the last pin left.
   */
  channelPinsUpdate: [data: GatewayChannelPinsUpdateDispatchData];
  /**
   * Emitted when a webhook of a channel is created, updated, or deleted.
   */
  webhooksUpdate: [data: GatewayWebhooksUpdateDispatchData];

  threadCreate: [thread: AnyThreadChannel];
  threadUpdate: [oldThread: AnyThreadChannel | null, newThread: AnyThreadChannel];
  threadDelete: [thread: AnyThreadChannel | null, data: GatewayThreadDeleteDispatchData];
  /**
   * Emitted when the bot gains access to a channel's threads, with the active ones and the bot's membership of each.
   */
  threadListSync: [
    threads: AnyThreadChannel[],
    members: ThreadMember[],
    data: GatewayThreadListSync,
  ];
  /**
   * Emitted when the bot's own thread member changes, e.g. its notification settings.
   */
  threadMemberUpdate: [oldMember: ThreadMember | null, newMember: ThreadMember];
  /**
   * Emitted when members are added to or removed from a thread. The removed members are the ones the cache held.
   */
  threadMembersUpdate: [
    added: ThreadMember[],
    removed: ThreadMember[],
    thread: AnyThreadChannel | null,
    data: GatewayThreadMembersUpdateDispatchData,
  ];

  messageCreate: [message: Message];
  messageUpdate: [oldMessage: Message | null, newMessage: Message];
  messageDelete: [message: Message | null, data: GatewayMessageDeleteDispatchData];
  messageDeleteBulk: [messages: Message[], data: GatewayMessageDeleteBulkDispatchData];

  /**
   * Emitted when a user reacts to a message. The reaction has its counts when the message is cached (`count` is
   * `null` otherwise), and the user is `null` when neither the payload (outside of guilds) nor the cache has it.
   */
  messageReactionAdd: [
    reaction: MessageReaction,
    user: User | null,
    details: MessageReactionAddEventDetails,
  ];
  /**
   * Emitted when a user removes their reaction. Like `messageReactionAdd`, `count` is `null` only when the message is
   * not cached: removing the last reaction of an emoji from a cached message gives a count of `0`.
   */
  messageReactionRemove: [
    reaction: MessageReaction,
    user: User | null,
    details: MessageReactionEventDetails,
  ];
  /**
   * Emitted when every reaction is removed from a message, with the reactions the cache held, by emoji.
   */
  messageReactionRemoveAll: [
    message: Message | null,
    reactions: Collection<string, MessageReaction>,
    data: GatewayMessageReactionRemoveAllDispatchData,
  ];
  /**
   * Emitted when every reaction with one emoji is removed from a message.
   */
  messageReactionRemoveEmoji: [reaction: MessageReaction];
  /**
   * Emitted when a user votes for a poll answer. The answer has its text and counts when the message is cached.
   */
  messagePollVoteAdd: [answer: PollAnswer, userId: string];
  messagePollVoteRemove: [answer: PollAnswer, userId: string];

  guildMemberAdd: [member: GuildMember];
  /**
   * `oldMember` is partial with `Partials.GuildMember` when the member was not cached.
   */
  guildMemberUpdate: [oldMember: GuildMember | PartialGuildMember | null, newMember: GuildMember];
  /**
   * `member` is partial with `Partials.GuildMember` when the member was not cached.
   */
  guildMemberRemove: [
    member: GuildMember | PartialGuildMember | null,
    data: GatewayGuildMemberRemoveDispatchData,
  ];
  /**
   * Emitted for each chunk of members Discord sends in answer to `client.members.request`, once it is cached.
   * `data` has the chunk's index and count, its nonce, and the requested IDs that are not members (`not_found`).
   */
  guildMembersChunk: [
    members: GuildMember[],
    guild: Guild | null,
    data: GatewayGuildMembersChunkDispatchData,
  ];

  guildRoleCreate: [role: Role];
  guildRoleUpdate: [oldRole: Role | null, newRole: Role];
  guildRoleDelete: [role: Role | null, data: GatewayGuildRoleDeleteDispatchData];

  userUpdate: [oldUser: User | null, newUser: User];

  /**
   * Emitted for every `GUILD_EMOJIS_UPDATE`, with every emoji the guild now has. Always emitted, cache or not: the
   * granular `emojiCreate`, `emojiUpdate`, and `emojiDelete` need the previous emojis, so the emojis cache.
   */
  guildEmojisUpdate: [guildId: string, emojis: GuildEmoji[]];
  /**
   * Emitted for each emoji a `GUILD_EMOJIS_UPDATE` adds, compared with the cache. Without an emojis cache (able to
   * enumerate its entries), the emoji events are not emitted: listen to `guildEmojisUpdate` instead.
   */
  emojiCreate: [emoji: GuildEmoji];
  emojiUpdate: [oldEmoji: GuildEmoji, newEmoji: GuildEmoji];
  emojiDelete: [emoji: GuildEmoji];

  /**
   * Emitted for every `GUILD_STICKERS_UPDATE`, with every sticker the guild now has, like `guildEmojisUpdate`.
   */
  guildStickersUpdate: [guildId: string, stickers: Sticker[]];
  /**
   * Emitted for each sticker a `GUILD_STICKERS_UPDATE` adds, compared with the cache, like the emoji events.
   */
  stickerCreate: [sticker: Sticker];
  stickerUpdate: [oldSticker: Sticker, newSticker: Sticker];
  stickerDelete: [sticker: Sticker];

  inviteCreate: [invite: GuildInvite];
  /**
   * Emitted when an invite is deleted or expires, with the cached invite if any.
   */
  inviteDelete: [invite: GuildInvite | null, data: GatewayInviteDeleteDispatchData];

  typingStart: [typing: Typing];
  /**
   * Emitted when a guild's voice server changes, e.g. to hand a voice connection a new endpoint.
   */
  voiceServerUpdate: [data: GatewayVoiceServerUpdateDispatchData];

  /**
   * Emitted when a user is banned. Bans from the gateway have no reason.
   */
  guildScheduledEventCreate: [event: GuildScheduledEvent];
  guildScheduledEventUpdate: [oldEvent: GuildScheduledEvent | null, newEvent: GuildScheduledEvent];
  guildScheduledEventDelete: [event: GuildScheduledEvent];
  /**
   * Emitted when a user subscribes to a scheduled event, with the cached event and user when there are.
   */
  guildScheduledEventUserAdd: [
    event: GuildScheduledEvent | null,
    user: User | null,
    data: GatewayGuildScheduledEventUserAddDispatchData,
  ];
  guildScheduledEventUserRemove: [
    event: GuildScheduledEvent | null,
    user: User | null,
    data: GatewayGuildScheduledEventUserRemoveDispatchData,
  ];
  stageInstanceCreate: [stageInstance: StageInstance];
  stageInstanceUpdate: [oldStageInstance: StageInstance | null, newStageInstance: StageInstance];
  stageInstanceDelete: [stageInstance: StageInstance];
  guildSoundboardSoundCreate: [sound: SoundboardSound];
  guildSoundboardSoundUpdate: [oldSound: SoundboardSound | null, newSound: SoundboardSound];
  /**
   * Emitted when a soundboard sound is deleted, with the cached sound when there is one.
   */
  guildSoundboardSoundDelete: [
    sound: SoundboardSound | null,
    data: GatewayGuildSoundboardSoundDeleteDispatchData,
  ];
  /**
   * Emitted when several soundboard sounds of a guild change at once.
   */
  guildSoundboardSoundsUpdate: [sounds: SoundboardSound[], guildId: string];
  /**
   * Emitted with the sounds of a guild, in answer to a request for them over the gateway.
   */
  soundboardSounds: [sounds: SoundboardSound[], guildId: string];

  guildBanAdd: [ban: GuildBan];
  /**
   * Emitted when a ban is lifted, with the cached ban (and its reason, if it was fetched) when there is one.
   */
  guildBanRemove: [ban: GuildBan];
  /**
   * Emitted when an entry is added to a guild's audit log. Needs the `GuildModeration` intent.
   */
  guildAuditLogEntryCreate: [entry: GuildAuditLogsEntry];
  autoModerationRuleCreate: [rule: AutoModerationRule];
  autoModerationRuleUpdate: [oldRule: AutoModerationRule | null, newRule: AutoModerationRule];
  autoModerationRuleDelete: [rule: AutoModerationRule];
  /**
   * Emitted when auto moderation takes an action. Needs the `AutoModerationExecution` intent.
   */
  autoModerationActionExecution: [execution: AutoModerationActionExecution];
  /**
   * Emitted when an integration of a guild is created, updated, or deleted.
   */
  guildIntegrationsUpdate: [guild: Guild | null, data: GatewayGuildIntegrationsUpdateDispatchData];
  integrationCreate: [integration: Integration];
  integrationUpdate: [oldIntegration: Integration | null, newIntegration: Integration];
  integrationDelete: [integration: Integration | null, data: GatewayIntegrationDeleteDispatchData];
  /**
   * Emitted when a user or a guild is granted a SKU of the application, by a purchase or a test entitlement.
   */
  entitlementCreate: [entitlement: Entitlement];
  /**
   * Emitted when an entitlement changes, e.g. a subscription renews. `oldEntitlement` is `null` when it was not
   * cached.
   */
  entitlementUpdate: [oldEntitlement: Entitlement | null, newEntitlement: Entitlement];
  /**
   * Emitted when an entitlement is deleted, which Discord only does for test entitlements and refunds.
   */
  entitlementDelete: [entitlement: Entitlement];
  /**
   * Emitted when a user subscribes to a SKU of the application.
   */
  subscriptionCreate: [subscription: Subscription];
  /**
   * Emitted when a subscription changes, e.g. it renews or is canceled. `oldSubscription` is `null` when it was not
   * cached.
   */
  subscriptionUpdate: [oldSubscription: Subscription | null, newSubscription: Subscription];
  /**
   * Emitted when a subscription is deleted.
   */
  subscriptionDelete: [subscription: Subscription];
  /**
   * Emitted when the permissions of an application command change in a guild. The new permissions are written to the
   * cache first, so `ApplicationCommandPermissionsManager#fetch` reads them.
   */
  applicationCommandPermissionsUpdate: [data: ApplicationCommandPermissionsUpdateData];
  /**
   * Emitted when a member joins, leaves, or moves between voice channels, or changes their voice settings.
   */
  voiceStateUpdate: [oldState: VoiceState | null, newState: VoiceState];
  /**
   * Emitted when a user sends an emoji reaction or a soundboard sound in a voice channel. Unlike discord.js, it is
   * emitted when the guild is not cached too, with `effect.guild` set to `null`.
   */
  voiceChannelEffectSend: [effect: VoiceChannelEffect];
  /**
   * Emitted when the status of a cached voice channel changes. Not emitted for a channel that is not cached, which
   * leaves nothing to compare the new status with.
   */
  voiceChannelStatusUpdate: [oldChannel: VoiceChannel, newChannel: VoiceChannel];
  /**
   * Emitted when the start time of the voice session of a cached voice channel changes. Not emitted for a channel
   * that is not cached.
   */
  voiceChannelStartTimeUpdate: [oldChannel: VoiceChannel, newChannel: VoiceChannel];
  /**
   * Emitted with the cached voice channels of a guild whose info Discord sent, in answer to
   * `client.channels.requestInfo`.
   */
  channelInfo: [channels: VoiceChannel[], guild: Guild | null];
  /**
   * Emitted when a member's status or activities change. Needs the `GuildPresences` intent.
   */
  presenceUpdate: [oldPresence: Presence | null, newPresence: Presence];
}

/**
 * The name of any of the events listed in {@link GatewayEventMap}.
 */
export type GatewayEventName = keyof GatewayEventMap;

/**
 * The events only the process that connects to Discord emits: a worker replaying forwarded dispatches never sees
 * them. Every other event comes from a dispatch, `raw` included, which {@link GatewayClient.replayDispatch} emits too.
 */
export type GatewayOnlyEventName =
  | "dispatch"
  | "shardReady"
  | "clientReady"
  | "shardResume"
  | "shardClose"
  | "shardError"
  | "cacheError"
  | "cacheSweep";

/**
 * The name of any event that comes from a dispatch, and so reaches a worker replaying the forwarded ones.
 */
export type DispatchEventName = Exclude<GatewayEventName, GatewayOnlyEventName>;

/**
 * The {@link GatewayOnlyEventName} events, for telling them from {@link DispatchEventName} ones at runtime.
 */
export const gatewayOnlyEvents: ReadonlySet<string> = new Set<GatewayOnlyEventName>([
  "dispatch",
  "shardReady",
  "clientReady",
  "shardResume",
  "shardClose",
  "shardError",
  "cacheError",
  "cacheSweep",
]);

/**
 * The name of every event a {@link GatewayClient} emits, mirroring the keys of {@link GatewayEventMap}, like
 * `@wolfstar/http-framework`'s own `Events`.
 *
 * @remarks
 * Each member's value is the plain event name, so they are interchangeable with the string literals accepted by
 * `GatewayClient#on`, `GatewayClient#emit`, and `Listener.Options.event`.
 *
 * @example
 * ```typescript
 * client.on(GatewayEvents.MessageCreate, (message) => console.log(message.content));
 * ```
 */
export enum GatewayEvents {
  Raw = "raw",
  Dispatch = "dispatch",
  ShardReady = "shardReady",
  ClientReady = "clientReady",
  ShardResume = "shardResume",
  ShardClose = "shardClose",
  ShardError = "shardError",
  Debug = "debug",
  CacheError = "cacheError",
  CacheSweep = "cacheSweep",
  GuildCreate = "guildCreate",
  GuildUpdate = "guildUpdate",
  GuildDelete = "guildDelete",
  GuildAvailable = "guildAvailable",
  GuildUnavailable = "guildUnavailable",
  ChannelCreate = "channelCreate",
  ChannelUpdate = "channelUpdate",
  ChannelDelete = "channelDelete",
  ChannelPinsUpdate = "channelPinsUpdate",
  WebhooksUpdate = "webhooksUpdate",
  ThreadCreate = "threadCreate",
  ThreadUpdate = "threadUpdate",
  ThreadDelete = "threadDelete",
  ThreadListSync = "threadListSync",
  ThreadMemberUpdate = "threadMemberUpdate",
  ThreadMembersUpdate = "threadMembersUpdate",
  MessageCreate = "messageCreate",
  MessageUpdate = "messageUpdate",
  MessageDelete = "messageDelete",
  MessageDeleteBulk = "messageDeleteBulk",
  MessageReactionAdd = "messageReactionAdd",
  MessageReactionRemove = "messageReactionRemove",
  MessageReactionRemoveAll = "messageReactionRemoveAll",
  MessageReactionRemoveEmoji = "messageReactionRemoveEmoji",
  MessagePollVoteAdd = "messagePollVoteAdd",
  MessagePollVoteRemove = "messagePollVoteRemove",
  GuildMemberAdd = "guildMemberAdd",
  GuildMemberUpdate = "guildMemberUpdate",
  GuildMemberRemove = "guildMemberRemove",
  GuildMembersChunk = "guildMembersChunk",
  GuildRoleCreate = "guildRoleCreate",
  GuildRoleUpdate = "guildRoleUpdate",
  GuildRoleDelete = "guildRoleDelete",
  UserUpdate = "userUpdate",
  GuildEmojisUpdate = "guildEmojisUpdate",
  EmojiCreate = "emojiCreate",
  EmojiUpdate = "emojiUpdate",
  EmojiDelete = "emojiDelete",
  GuildStickersUpdate = "guildStickersUpdate",
  StickerCreate = "stickerCreate",
  StickerUpdate = "stickerUpdate",
  StickerDelete = "stickerDelete",
  InviteCreate = "inviteCreate",
  InviteDelete = "inviteDelete",
  TypingStart = "typingStart",
  VoiceServerUpdate = "voiceServerUpdate",
  GuildScheduledEventCreate = "guildScheduledEventCreate",
  GuildScheduledEventUpdate = "guildScheduledEventUpdate",
  GuildScheduledEventDelete = "guildScheduledEventDelete",
  GuildScheduledEventUserAdd = "guildScheduledEventUserAdd",
  GuildScheduledEventUserRemove = "guildScheduledEventUserRemove",
  StageInstanceCreate = "stageInstanceCreate",
  StageInstanceUpdate = "stageInstanceUpdate",
  StageInstanceDelete = "stageInstanceDelete",
  GuildSoundboardSoundCreate = "guildSoundboardSoundCreate",
  GuildSoundboardSoundUpdate = "guildSoundboardSoundUpdate",
  GuildSoundboardSoundDelete = "guildSoundboardSoundDelete",
  GuildSoundboardSoundsUpdate = "guildSoundboardSoundsUpdate",
  SoundboardSounds = "soundboardSounds",
  GuildBanAdd = "guildBanAdd",
  GuildBanRemove = "guildBanRemove",
  GuildAuditLogEntryCreate = "guildAuditLogEntryCreate",
  AutoModerationRuleCreate = "autoModerationRuleCreate",
  AutoModerationRuleUpdate = "autoModerationRuleUpdate",
  AutoModerationRuleDelete = "autoModerationRuleDelete",
  AutoModerationActionExecution = "autoModerationActionExecution",
  GuildIntegrationsUpdate = "guildIntegrationsUpdate",
  IntegrationCreate = "integrationCreate",
  IntegrationUpdate = "integrationUpdate",
  IntegrationDelete = "integrationDelete",
  EntitlementCreate = "entitlementCreate",
  EntitlementUpdate = "entitlementUpdate",
  EntitlementDelete = "entitlementDelete",
  SubscriptionCreate = "subscriptionCreate",
  SubscriptionUpdate = "subscriptionUpdate",
  SubscriptionDelete = "subscriptionDelete",
  ApplicationCommandPermissionsUpdate = "applicationCommandPermissionsUpdate",
  VoiceStateUpdate = "voiceStateUpdate",
  VoiceChannelEffectSend = "voiceChannelEffectSend",
  VoiceChannelStatusUpdate = "voiceChannelStatusUpdate",
  VoiceChannelStartTimeUpdate = "voiceChannelStartTimeUpdate",
  ChannelInfo = "channelInfo",
  PresenceUpdate = "presenceUpdate",
}

declare module "@wolfstar/http-framework" {
  interface ClientEvents extends GatewayEventMap {}
}
