import { GatewayDispatchEvents } from "discord-api-types/v10";
import type {
  APIEmoji,
  APIMessage,
  APIGuildMember,
  APIRole,
  APISoundboardSound,
  APISticker,
  GatewayDispatchPayload,
  GatewayGuildCreateDispatchData,
  GatewayGuildMembersChunkDispatchData,
  GatewayGuildSoundboardSoundsUpdateDispatchData,
  GatewaySoundboardSoundsDispatchData,
  GatewayThreadListSync,
  GatewayThreadMembersUpdateDispatchData,
  Snowflake,
} from "discord-api-types/v10";
import {
  applicationCommandPermissionsKey,
  autoModerationRuleKey,
  banKey,
  emojiKey,
  guildScopedKey,
  integrationKey,
  inviteKey,
  memberKey,
  messageKey,
  presenceKey,
  roleKey,
  scheduledEventKey,
  soundboardSoundKey,
  stageInstanceKey,
  stickerKey,
  threadMemberKey,
  voiceStateKey,
} from "./keys.js";
import { isObject, mergeValues } from "./merge.js";
import { addReaction, countPollVote, removeReaction, removeReactionEmoji } from "./reactions.js";
import { isIterableCache, type Cache, type CacheEntityName, type EntityCache } from "./types.js";

export { mergeValues };

// A record rather than an array so the compiler enforces that every entity cache is listed.
const cacheEntityNameRecord: Record<CacheEntityName, true> = {
  applicationCommandPermissions: true,
  auditLogEntries: true,
  autoModerationRules: true,
  bans: true,
  channels: true,
  emojis: true,
  entitlements: true,
  guilds: true,
  integrations: true,
  invites: true,
  members: true,
  messages: true,
  presences: true,
  roles: true,
  scheduledEvents: true,
  soundboardSounds: true,
  stageInstances: true,
  stickers: true,
  subscriptions: true,
  threadMembers: true,
  threads: true,
  users: true,
  voiceStates: true,
};

/**
 * The name of every entity cache held by a {@link Cache}.
 */
export const CacheEntityNames = Object.keys(cacheEntityNameRecord) as readonly CacheEntityName[];

/**
 * The entity caches whose keys start with the ID of the guild the entity belongs to (`${guildId}:...`).
 *
 * @internal
 */
export const GuildKeyedCacheEntityNames = [
  "auditLogEntries",
  "autoModerationRules",
  "bans",
  "emojis",
  "integrations",
  "members",
  "presences",
  "roles",
  "scheduledEvents",
  "soundboardSounds",
  "stageInstances",
  "stickers",
  "voiceStates",
] as const satisfies readonly CacheEntityName[];

/**
 * The entity caches keyed by the entity's own ID, which only know their guild through the stored `guild_id`.
 *
 * @internal
 */
export const GuildFieldCacheEntityNames = [
  "applicationCommandPermissions",
  "channels",
  "threads",
  "threadMembers",
  "messages",
  "invites",
] as const satisfies readonly CacheEntityName[];

/**
 * A single mutation a gateway dispatch produces on a {@link Cache}.
 */
export type CacheOperation =
  | {
      type: "upsert";
      store: CacheEntityName;
      key: string;
      raw: unknown;
      /** Whether to shallow-merge `raw` onto the existing value, used for partial updates. */
      merge?: boolean;
    }
  | {
      type: "update";
      store: CacheEntityName;
      key: string;
      /** Computes the new value from the cached one. Nothing is written when the key is not cached. */
      update: (value: unknown) => unknown;
    }
  | { type: "delete"; store: CacheEntityName; key: string }
  | {
      type: "deletePrefix";
      store: CacheEntityName;
      prefix: string;
      /** The guild the deleted entries are exactly the entries of, see {@link EntityCache.deleteGuild}. */
      guildId?: Snowflake;
    }
  | {
      type: "deleteWhere";
      store: CacheEntityName;
      predicate: (value: unknown) => boolean;
      /** The guild the deleted entries are exactly the entries of, see {@link EntityCache.deleteGuild}. */
      guildId?: Snowflake;
    };

/**
 * What {@link createCacheOperations} needs to know besides the dispatch.
 */
export interface CacheOperationContext {
  /**
   * The bot's user ID. Reactions and poll votes only carry the voter's ID, so without it the cached `me` and
   * `me_voted` flags are never set.
   */
  clientUserId?: string;
}

/**
 * Translates a gateway dispatch into the list of {@link CacheOperation}s it implies, including the cascades (e.g.
 * `CHANNEL_DELETE` also drops that channel's messages).
 *
 * @remarks
 * This is a pure function, it does not touch any cache. Use {@link applyGatewayDispatch} to apply them.
 * `INTERACTION_CREATE` is intentionally ignored: interactions are short-lived and never cached.
 *
 * @param payload The gateway dispatch payload.
 * @param context The bot's user ID, for the `me` flags of reactions and poll votes.
 */
export function createCacheOperations(
  payload: GatewayDispatchPayload,
  context: CacheOperationContext = {},
): CacheOperation[] {
  const { clientUserId } = context;
  const operations: CacheOperation[] = [];

  switch (payload.t) {
    case GatewayDispatchEvents.ApplicationCommandPermissionsUpdate: {
      const data = payload.d;
      operations.push({
        type: "upsert",
        store: "applicationCommandPermissions",
        key: applicationCommandPermissionsKey(data.application_id, data.guild_id, data.id),
        raw: data,
      });
      break;
    }

    case GatewayDispatchEvents.AutoModerationRuleCreate:
    case GatewayDispatchEvents.AutoModerationRuleUpdate: {
      const data = payload.d;
      operations.push({
        type: "upsert",
        store: "autoModerationRules",
        key: autoModerationRuleKey(data.guild_id, data.id),
        raw: data,
      });
      break;
    }

    case GatewayDispatchEvents.AutoModerationRuleDelete: {
      const data = payload.d;
      operations.push({
        type: "delete",
        store: "autoModerationRules",
        key: autoModerationRuleKey(data.guild_id, data.id),
      });
      break;
    }

    case GatewayDispatchEvents.ChannelCreate:
    case GatewayDispatchEvents.ChannelUpdate: {
      const data = payload.d;
      operations.push({
        type: "upsert",
        store: "channels",
        key: data.id,
        raw: data,
        merge: payload.t === GatewayDispatchEvents.ChannelUpdate,
      });
      break;
    }

    case GatewayDispatchEvents.ChannelDelete: {
      const data = payload.d;
      operations.push({ type: "delete", store: "channels", key: data.id });
      operations.push({ type: "deletePrefix", store: "messages", prefix: `${data.id}:` });
      break;
    }

    case GatewayDispatchEvents.EntitlementCreate:
    case GatewayDispatchEvents.EntitlementUpdate: {
      const data = payload.d;
      operations.push({ type: "upsert", store: "entitlements", key: data.id, raw: data });
      break;
    }

    case GatewayDispatchEvents.EntitlementDelete: {
      operations.push({ type: "delete", store: "entitlements", key: payload.d.id });
      break;
    }

    case GatewayDispatchEvents.GuildAuditLogEntryCreate: {
      const data = payload.d;
      operations.push({
        type: "upsert",
        store: "auditLogEntries",
        key: guildScopedKey(data.guild_id, data.id),
        raw: data,
      });
      break;
    }

    case GatewayDispatchEvents.GuildBanAdd: {
      const data = payload.d;
      operations.push({
        type: "upsert",
        store: "bans",
        key: banKey(data.guild_id, data.user.id),
        raw: data,
      });
      operations.push({ type: "upsert", store: "users", key: data.user.id, raw: data.user });
      break;
    }

    case GatewayDispatchEvents.GuildBanRemove: {
      const data = payload.d;
      operations.push({ type: "delete", store: "bans", key: banKey(data.guild_id, data.user.id) });
      operations.push({ type: "upsert", store: "users", key: data.user.id, raw: data.user });
      break;
    }

    case GatewayDispatchEvents.GuildCreate: {
      hydrateGuildCreate(operations, payload.d);
      break;
    }

    case GatewayDispatchEvents.GuildUpdate: {
      // Like `GUILD_CREATE`, the roles and emojis go to their own entity caches rather than the guild entry.
      const { roles, emojis, stickers, ...data } = payload.d;
      operations.push({ type: "upsert", store: "guilds", key: data.id, raw: data, merge: true });
      for (const role of roles ?? []) hydrateRole(operations, data.id, role);
      for (const emoji of emojis ?? []) hydrateEmoji(operations, data.id, emoji);
      for (const sticker of stickers ?? []) hydrateSticker(operations, data.id, sticker);
      break;
    }

    case GatewayDispatchEvents.GuildDelete: {
      const data = payload.d;
      // An `unavailable` guild is an outage, not a removal: keep its data around until it comes back.
      if (data.unavailable) {
        operations.push({ type: "upsert", store: "guilds", key: data.id, raw: data, merge: true });
        break;
      }

      operations.push({ type: "delete", store: "guilds", key: data.id });
      deleteGuildScopedResources(operations, data.id);
      break;
    }

    case GatewayDispatchEvents.GuildEmojisUpdate: {
      const data = payload.d;
      operations.push({
        type: "deletePrefix",
        store: "emojis",
        prefix: `${data.guild_id}:`,
        guildId: data.guild_id,
      });
      for (const emoji of data.emojis) {
        if (!emoji.id) continue;
        operations.push({
          type: "upsert",
          store: "emojis",
          key: emojiKey(data.guild_id, emoji.id),
          raw: withGuildId(emoji, data.guild_id),
        });
      }
      break;
    }

    case GatewayDispatchEvents.GuildStickersUpdate: {
      const data = payload.d;
      operations.push({
        type: "deletePrefix",
        store: "stickers",
        prefix: `${data.guild_id}:`,
        guildId: data.guild_id,
      });
      for (const sticker of data.stickers) {
        operations.push({
          type: "upsert",
          store: "stickers",
          key: stickerKey(data.guild_id, sticker.id),
          raw: withGuildId(sticker, data.guild_id),
        });
      }
      break;
    }

    case GatewayDispatchEvents.GuildMemberAdd:
    case GatewayDispatchEvents.GuildMemberUpdate: {
      const data = payload.d;
      operations.push({
        type: "upsert",
        store: "members",
        key: memberKey(data.guild_id, data.user.id),
        raw: data,
        merge: true,
      });
      operations.push({ type: "upsert", store: "users", key: data.user.id, raw: data.user });
      break;
    }

    case GatewayDispatchEvents.GuildMemberRemove: {
      const data = payload.d;
      operations.push({
        type: "delete",
        store: "members",
        key: memberKey(data.guild_id, data.user.id),
      });
      operations.push({ type: "upsert", store: "users", key: data.user.id, raw: data.user });
      break;
    }

    case GatewayDispatchEvents.GuildMembersChunk: {
      hydrateGuildMembersChunk(operations, payload.d);
      break;
    }

    case GatewayDispatchEvents.GuildRoleCreate:
    case GatewayDispatchEvents.GuildRoleUpdate: {
      const data = payload.d;
      operations.push({
        type: "upsert",
        store: "roles",
        key: roleKey(data.guild_id, data.role.id),
        raw: withGuildId(data.role, data.guild_id),
        merge: payload.t === GatewayDispatchEvents.GuildRoleUpdate,
      });
      break;
    }

    case GatewayDispatchEvents.GuildRoleDelete: {
      const data = payload.d;
      operations.push({
        type: "delete",
        store: "roles",
        key: roleKey(data.guild_id, data.role_id),
      });
      break;
    }

    case GatewayDispatchEvents.GuildScheduledEventCreate:
    case GatewayDispatchEvents.GuildScheduledEventUpdate: {
      const data = payload.d;
      operations.push({
        type: "upsert",
        store: "scheduledEvents",
        key: scheduledEventKey(data.guild_id, data.id),
        raw: data,
        merge: true,
      });
      if (data.creator) {
        operations.push({
          type: "upsert",
          store: "users",
          key: data.creator.id,
          raw: data.creator,
        });
      }
      break;
    }

    case GatewayDispatchEvents.GuildScheduledEventDelete: {
      const data = payload.d;
      operations.push({
        type: "delete",
        store: "scheduledEvents",
        key: scheduledEventKey(data.guild_id, data.id),
      });
      break;
    }

    case GatewayDispatchEvents.GuildSoundboardSoundCreate:
    case GatewayDispatchEvents.GuildSoundboardSoundUpdate: {
      const data = payload.d;
      if (!data.guild_id) break;
      operations.push({
        type: "upsert",
        store: "soundboardSounds",
        key: soundboardSoundKey(data.guild_id, data.sound_id),
        raw: data,
        merge: payload.t === GatewayDispatchEvents.GuildSoundboardSoundUpdate,
      });
      break;
    }

    case GatewayDispatchEvents.GuildSoundboardSoundDelete: {
      const data = payload.d;
      operations.push({
        type: "delete",
        store: "soundboardSounds",
        key: soundboardSoundKey(data.guild_id, data.sound_id),
      });
      break;
    }

    case GatewayDispatchEvents.GuildSoundboardSoundsUpdate: {
      hydrateGuildSoundboardSoundsUpdate(operations, payload.d);
      break;
    }

    case GatewayDispatchEvents.SoundboardSounds: {
      hydrateSoundboardSounds(operations, payload.d);
      break;
    }

    case GatewayDispatchEvents.IntegrationCreate:
    case GatewayDispatchEvents.IntegrationUpdate: {
      const data = payload.d;
      operations.push({
        type: "upsert",
        store: "integrations",
        key: integrationKey(data.guild_id, data.id),
        raw: data,
        merge: true,
      });
      break;
    }

    case GatewayDispatchEvents.IntegrationDelete: {
      const data = payload.d;
      operations.push({
        type: "delete",
        store: "integrations",
        key: integrationKey(data.guild_id, data.id),
      });
      break;
    }

    case GatewayDispatchEvents.InviteCreate: {
      const data = payload.d;
      operations.push({
        type: "upsert",
        store: "invites",
        key: inviteKey(data.guild_id, data.code),
        raw: data,
      });
      break;
    }

    case GatewayDispatchEvents.InviteDelete: {
      const data = payload.d;
      operations.push({
        type: "delete",
        store: "invites",
        key: inviteKey(data.guild_id, data.code),
      });
      break;
    }

    case GatewayDispatchEvents.MessageCreate:
    case GatewayDispatchEvents.MessageUpdate: {
      const data = payload.d;
      operations.push({
        type: "upsert",
        store: "messages",
        key: messageKey(data.channel_id, data.id),
        raw: data,
        merge: payload.t === GatewayDispatchEvents.MessageUpdate,
      });

      const author = "author" in data ? data.author : undefined;
      if (author) {
        operations.push({ type: "upsert", store: "users", key: author.id, raw: author });
        if (data.member && data.guild_id) {
          operations.push({
            type: "upsert",
            store: "members",
            key: memberKey(data.guild_id, author.id),
            raw: withGuildId(data.member, data.guild_id),
            merge: true,
          });
        }
      }
      break;
    }

    case GatewayDispatchEvents.MessageDelete: {
      const data = payload.d;
      operations.push({
        type: "delete",
        store: "messages",
        key: messageKey(data.channel_id, data.id),
      });
      break;
    }

    case GatewayDispatchEvents.MessageDeleteBulk: {
      const data = payload.d;
      for (const id of data.ids) {
        operations.push({
          type: "delete",
          store: "messages",
          key: messageKey(data.channel_id, id),
        });
      }
      break;
    }

    case GatewayDispatchEvents.MessageReactionAdd: {
      const data = payload.d;
      operations.push(
        updateMessage(data.channel_id, data.message_id, (message) =>
          addReaction(message, data, clientUserId),
        ),
      );
      // Guild reactions carry the reacting member, like messages carry their author.
      const user = data.member?.user;
      if (user && data.guild_id) {
        operations.push({ type: "upsert", store: "users", key: user.id, raw: user });
        operations.push({
          type: "upsert",
          store: "members",
          key: memberKey(data.guild_id, user.id),
          raw: withGuildId(data.member!, data.guild_id),
          merge: true,
        });
      }
      break;
    }

    case GatewayDispatchEvents.MessageReactionRemove: {
      const data = payload.d;
      operations.push(
        updateMessage(data.channel_id, data.message_id, (message) =>
          removeReaction(message, data, clientUserId),
        ),
      );
      break;
    }

    case GatewayDispatchEvents.MessageReactionRemoveAll: {
      const data = payload.d;
      operations.push(
        updateMessage(data.channel_id, data.message_id, (message) => ({
          ...message,
          reactions: [],
        })),
      );
      break;
    }

    case GatewayDispatchEvents.MessageReactionRemoveEmoji: {
      const data = payload.d;
      operations.push(
        updateMessage(data.channel_id, data.message_id, (message) =>
          removeReactionEmoji(message, data.emoji),
        ),
      );
      break;
    }

    case GatewayDispatchEvents.MessagePollVoteAdd:
    case GatewayDispatchEvents.MessagePollVoteRemove: {
      const data = payload.d;
      const delta = payload.t === GatewayDispatchEvents.MessagePollVoteAdd ? 1 : -1;
      operations.push(
        updateMessage(data.channel_id, data.message_id, (message) =>
          countPollVote(message, data, delta, clientUserId),
        ),
      );
      break;
    }

    case GatewayDispatchEvents.PresenceUpdate: {
      const data = payload.d;
      operations.push({
        type: "upsert",
        store: "presences",
        key: presenceKey(data.guild_id, data.user.id),
        raw: data,
        merge: true,
      });
      operations.push({
        type: "upsert",
        store: "users",
        key: data.user.id,
        raw: data.user,
        merge: true,
      });
      break;
    }

    case GatewayDispatchEvents.Ready: {
      const data = payload.d;
      operations.push({ type: "upsert", store: "users", key: data.user.id, raw: data.user });
      for (const guild of data.guilds) {
        operations.push({
          type: "upsert",
          store: "guilds",
          key: guild.id,
          raw: guild,
          merge: true,
        });
      }
      break;
    }

    case GatewayDispatchEvents.StageInstanceCreate:
    case GatewayDispatchEvents.StageInstanceUpdate: {
      const data = payload.d;
      operations.push({
        type: "upsert",
        store: "stageInstances",
        key: stageInstanceKey(data.guild_id, data.channel_id),
        raw: data,
        merge: true,
      });
      break;
    }

    case GatewayDispatchEvents.StageInstanceDelete: {
      const data = payload.d;
      operations.push({
        type: "delete",
        store: "stageInstances",
        key: stageInstanceKey(data.guild_id, data.channel_id),
      });
      break;
    }

    case GatewayDispatchEvents.SubscriptionCreate:
    case GatewayDispatchEvents.SubscriptionUpdate: {
      const data = payload.d;
      operations.push({ type: "upsert", store: "subscriptions", key: data.id, raw: data });
      break;
    }

    case GatewayDispatchEvents.SubscriptionDelete: {
      operations.push({ type: "delete", store: "subscriptions", key: payload.d.id });
      break;
    }

    case GatewayDispatchEvents.ThreadCreate:
    case GatewayDispatchEvents.ThreadUpdate: {
      const data = payload.d;
      operations.push({
        type: "upsert",
        store: "threads",
        key: data.id,
        raw: data,
        merge: payload.t === GatewayDispatchEvents.ThreadUpdate,
      });

      const member = "member" in data ? data.member : undefined;
      if (member?.user_id) {
        operations.push({
          type: "upsert",
          store: "threadMembers",
          key: threadMemberKey(data.id, member.user_id),
          // Thread members carry no guild ID of their own: without it, `GUILD_DELETE` could not sweep them.
          raw: data.guild_id ? withGuildId(member, data.guild_id) : member,
          merge: true,
        });
      }
      break;
    }

    case GatewayDispatchEvents.ThreadDelete: {
      const data = payload.d;
      operations.push({ type: "delete", store: "threads", key: data.id });
      operations.push({ type: "deletePrefix", store: "threadMembers", prefix: `${data.id}:` });
      operations.push({ type: "deletePrefix", store: "messages", prefix: `${data.id}:` });
      break;
    }

    case GatewayDispatchEvents.ThreadListSync: {
      hydrateThreadListSync(operations, payload.d);
      break;
    }

    case GatewayDispatchEvents.ThreadMemberUpdate: {
      const data = payload.d;
      if (!data.id || !data.user_id) break;
      operations.push({
        type: "upsert",
        store: "threadMembers",
        key: threadMemberKey(data.id, data.user_id),
        raw: data,
        merge: true,
      });
      break;
    }

    case GatewayDispatchEvents.ThreadMembersUpdate: {
      hydrateThreadMembersUpdate(operations, payload.d);
      break;
    }

    case GatewayDispatchEvents.UserUpdate: {
      const data = payload.d;
      operations.push({ type: "upsert", store: "users", key: data.id, raw: data, merge: true });
      break;
    }

    // The three voice channel dispatches only patch ephemeral fields of a cached channel: they never cache one.
    case GatewayDispatchEvents.VoiceChannelStatusUpdate: {
      const data = payload.d;
      operations.push(patchChannel(data.id, { status: data.status ?? null }));
      break;
    }

    case GatewayDispatchEvents.VoiceChannelStartTimeUpdate: {
      const data = payload.d;
      operations.push(patchChannel(data.id, { voice_start_time: data.voice_start_time ?? null }));
      break;
    }

    case GatewayDispatchEvents.ChannelInfo: {
      for (const channel of payload.d.channels) {
        const { id, ...fields } = channel;
        operations.push(patchChannel(id, fields));
      }
      break;
    }

    case GatewayDispatchEvents.VoiceStateUpdate: {
      const data = payload.d;
      if (!data.guild_id) break;

      const key = voiceStateKey(data.guild_id, data.user_id);
      if (data.channel_id) {
        operations.push({ type: "upsert", store: "voiceStates", key, raw: data, merge: true });
      } else {
        operations.push({ type: "delete", store: "voiceStates", key });
      }

      const user = data.member?.user;
      if (data.member && user) {
        operations.push({ type: "upsert", store: "users", key: user.id, raw: user });
        operations.push({
          type: "upsert",
          store: "members",
          key: memberKey(data.guild_id, user.id),
          raw: withGuildId(data.member, data.guild_id),
          merge: true,
        });
      }
      break;
    }

    default:
      break;
  }

  return operations;
}

/**
 * The outcome of one write {@link applyCacheOperations} made.
 */
export interface CacheOperationResult {
  /**
   * The entity cache written to.
   */
  entity: CacheEntityName;
  /**
   * The key of the entry.
   */
  key: string;
  /**
   * What happened to the entry.
   */
  type: "upsert" | "update" | "delete";
  /**
   * The entry before the write, `undefined` when it was not cached.
   */
  existing?: unknown;
  /**
   * The entry after an upsert or an update.
   */
  added?: unknown;
}

/**
 * Applies a list of {@link CacheOperation}s to a {@link Cache}, sequentially and in order.
 *
 * @remarks
 * Operations on an entity cache the cache does not hold are skipped, and so are the scans (`deletePrefix` and
 * `deleteWhere` without a guild index) of an entity cache that cannot enumerate its entries.
 *
 * @param cache The cache to mutate.
 * @param operations The operations to apply, usually created by {@link createCacheOperations}.
 * @returns One result per entry written or deleted, in order. `deleteGuild` deletions are not listed.
 */
export async function applyCacheOperations(
  cache: Cache,
  operations: readonly CacheOperation[],
): Promise<CacheOperationResult[]> {
  const results: CacheOperationResult[] = [];
  for (const operation of operations) {
    const store = cache[operation.store] as EntityCache<unknown> | undefined;
    if (store === undefined) continue;

    const entity = operation.store;
    switch (operation.type) {
      case "upsert": {
        const { existing, added } = await store.upsert(operation.key, operation.raw as never, {
          overwrite: !operation.merge,
        });
        results.push({ entity, key: operation.key, type: "upsert", existing, added });
        break;
      }
      case "update": {
        const existing = await store.get(operation.key);
        if (existing === undefined) break;

        const added = operation.update(existing);
        await store.set(operation.key, added);
        results.push({ entity, key: operation.key, type: "update", existing, added });
        break;
      }
      case "delete": {
        const existing = await store.get(operation.key);
        if (await store.delete(operation.key)) {
          results.push({ entity, key: operation.key, type: "delete", existing });
        }
        break;
      }
      case "deletePrefix":
        if (await deleteGuildThroughIndex(store, operation.guildId)) break;
        if (!isIterableCache(store)) break;
        for (const [key, value] of await store.entries()) {
          if (key.startsWith(operation.prefix) && (await store.delete(key))) {
            results.push({ entity, key, type: "delete", existing: value });
          }
        }
        break;
      case "deleteWhere":
        if (await deleteGuildThroughIndex(store, operation.guildId)) break;
        if (!isIterableCache(store)) break;
        for (const [key, value] of await store.entries()) {
          if (operation.predicate(value) && (await store.delete(key))) {
            results.push({ entity, key, type: "delete", existing: value });
          }
        }
        break;
    }
  }

  return results;
}

/**
 * Deletes a guild's entries through the store's guild index, when it has one.
 *
 * @returns Whether the entries were deleted, `false` when the caller has to scan the store instead.
 */
async function deleteGuildThroughIndex(
  store: EntityCache<unknown>,
  guildId: Snowflake | undefined,
): Promise<boolean> {
  if (guildId === undefined || store.deleteGuild === undefined) return false;
  return (await store.deleteGuild(guildId)) !== null;
}

/**
 * Writes a gateway dispatch into every relevant entity cache of a {@link Cache}.
 *
 * @param cache The cache to mutate.
 * @param payload The gateway dispatch payload.
 * @param context The bot's user ID, for the `me` flags of reactions and poll votes.
 */
export function applyGatewayDispatch(
  cache: Cache,
  payload: GatewayDispatchPayload,
  context?: CacheOperationContext,
): Promise<CacheOperationResult[]> {
  return applyCacheOperations(cache, createCacheOperations(payload, context));
}

function hydrateGuildCreate(
  operations: CacheOperation[],
  guild: GatewayGuildCreateDispatchData,
): void {
  // Unavailable guilds carry no data besides their ID, see `GuildDelete`.
  if ("unavailable" in guild && guild.unavailable) {
    operations.push({ type: "upsert", store: "guilds", key: guild.id, raw: guild, merge: true });
    return;
  }

  const {
    channels,
    threads,
    members,
    presences,
    voice_states: voiceStates,
    stage_instances: stageInstances,
    guild_scheduled_events: scheduledEvents,
    soundboard_sounds: soundboardSounds,
    roles,
    emojis,
    stickers,
    ...rest
  } = guild;
  // Collections are stored in their own entity caches, keeping the guild entry small. A guild with data is available,
  // even when Discord omits `unavailable`: a store that merges (the structure caches) must not keep the flag `READY` or
  // an outage set.
  operations.push({
    type: "upsert",
    store: "guilds",
    key: guild.id,
    raw: { ...rest, unavailable: false },
  });

  for (const channel of channels ?? []) {
    operations.push({
      type: "upsert",
      store: "channels",
      key: channel.id,
      raw: withGuildId(channel, guild.id),
    });
  }

  for (const thread of threads ?? []) {
    operations.push({
      type: "upsert",
      store: "threads",
      key: thread.id,
      raw: withGuildId(thread, guild.id),
    });
    if (thread.member?.user_id) {
      operations.push({
        type: "upsert",
        store: "threadMembers",
        key: threadMemberKey(thread.id, thread.member.user_id),
        raw: withGuildId(thread.member, guild.id),
      });
    }
  }

  for (const member of members ?? []) hydrateMember(operations, guild.id, member);

  for (const presence of presences ?? []) {
    operations.push({
      type: "upsert",
      store: "presences",
      key: presenceKey(guild.id, presence.user.id),
      raw: withGuildId(presence, guild.id),
    });
  }

  for (const role of roles ?? []) hydrateRole(operations, guild.id, role);
  for (const emoji of emojis ?? []) hydrateEmoji(operations, guild.id, emoji);
  for (const sticker of stickers ?? []) hydrateSticker(operations, guild.id, sticker);

  for (const voiceState of voiceStates ?? []) {
    if (!voiceState.channel_id) continue;
    operations.push({
      type: "upsert",
      store: "voiceStates",
      key: voiceStateKey(guild.id, voiceState.user_id),
      raw: withGuildId(voiceState, guild.id),
    });
  }

  for (const stageInstance of stageInstances ?? []) {
    operations.push({
      type: "upsert",
      store: "stageInstances",
      key: stageInstanceKey(guild.id, stageInstance.channel_id),
      raw: stageInstance,
    });
  }

  for (const scheduledEvent of scheduledEvents ?? []) {
    operations.push({
      type: "upsert",
      store: "scheduledEvents",
      key: scheduledEventKey(guild.id, scheduledEvent.id),
      raw: scheduledEvent,
    });
  }

  for (const sound of soundboardSounds ?? []) hydrateSoundboardSound(operations, guild.id, sound);
}

function hydrateGuildMembersChunk(
  operations: CacheOperation[],
  data: GatewayGuildMembersChunkDispatchData,
): void {
  for (const member of data.members) hydrateMember(operations, data.guild_id, member);
  for (const presence of data.presences ?? []) {
    operations.push({
      type: "upsert",
      store: "presences",
      key: presenceKey(data.guild_id, presence.user.id),
      raw: withGuildId(presence, data.guild_id),
    });
  }
}

function hydrateGuildSoundboardSoundsUpdate(
  operations: CacheOperation[],
  data: GatewayGuildSoundboardSoundsUpdateDispatchData,
): void {
  operations.push({
    type: "deletePrefix",
    store: "soundboardSounds",
    prefix: `${data.guild_id}:`,
    guildId: data.guild_id,
  });
  for (const sound of data.soundboard_sounds)
    hydrateSoundboardSound(operations, data.guild_id, sound);
}

function hydrateSoundboardSounds(
  operations: CacheOperation[],
  data: GatewaySoundboardSoundsDispatchData,
): void {
  for (const sound of data.soundboard_sounds)
    hydrateSoundboardSound(operations, data.guild_id, sound);
}

function hydrateThreadListSync(operations: CacheOperation[], data: GatewayThreadListSync): void {
  for (const thread of data.threads) {
    operations.push({
      type: "upsert",
      store: "threads",
      key: thread.id,
      raw: withGuildId(thread, data.guild_id),
      merge: true,
    });
  }

  for (const member of data.members) {
    if (!member.id || !member.user_id) continue;
    operations.push({
      type: "upsert",
      store: "threadMembers",
      key: threadMemberKey(member.id, member.user_id),
      raw: withGuildId(member, data.guild_id),
      merge: true,
    });
  }
}

function hydrateThreadMembersUpdate(
  operations: CacheOperation[],
  data: GatewayThreadMembersUpdateDispatchData,
): void {
  for (const member of data.added_members ?? []) {
    if (!member.user_id) continue;
    operations.push({
      type: "upsert",
      store: "threadMembers",
      key: threadMemberKey(data.id, member.user_id),
      raw: withGuildId(member, data.guild_id),
      merge: true,
    });
  }

  for (const userId of data.removed_member_ids ?? []) {
    operations.push({
      type: "delete",
      store: "threadMembers",
      key: threadMemberKey(data.id, userId),
    });
  }
}

function hydrateMember(
  operations: CacheOperation[],
  guildId: Snowflake,
  member: APIGuildMember,
): void {
  if (!member.user) return;

  operations.push({
    type: "upsert",
    store: "members",
    key: memberKey(guildId, member.user.id),
    raw: withGuildId(member, guildId),
    merge: true,
  });
  operations.push({ type: "upsert", store: "users", key: member.user.id, raw: member.user });
}

function hydrateRole(operations: CacheOperation[], guildId: Snowflake, role: APIRole): void {
  operations.push({
    type: "upsert",
    store: "roles",
    key: roleKey(guildId, role.id),
    raw: withGuildId(role, guildId),
  });
}

function hydrateEmoji(operations: CacheOperation[], guildId: Snowflake, emoji: APIEmoji): void {
  if (!emoji.id) return;
  operations.push({
    type: "upsert",
    store: "emojis",
    key: emojiKey(guildId, emoji.id),
    raw: withGuildId(emoji, guildId),
  });
}

function hydrateSticker(
  operations: CacheOperation[],
  guildId: Snowflake,
  sticker: APISticker,
): void {
  operations.push({
    type: "upsert",
    store: "stickers",
    key: stickerKey(guildId, sticker.id),
    raw: withGuildId(sticker, guildId),
  });
}

function hydrateSoundboardSound(
  operations: CacheOperation[],
  guildId: Snowflake,
  sound: APISoundboardSound,
): void {
  operations.push({
    type: "upsert",
    store: "soundboardSounds",
    key: soundboardSoundKey(guildId, sound.sound_id),
    raw: withGuildId(sound, guildId),
  });
}

function deleteGuildScopedResources(operations: CacheOperation[], guildId: Snowflake): void {
  // Every operation carries the guild, so a store indexing its entries by guild skips the scans below.
  // Entities keyed by `${guildId}:...` can be dropped by prefix, which only reads the keys.
  for (const store of GuildKeyedCacheEntityNames) {
    operations.push({ type: "deletePrefix", store, prefix: `${guildId}:`, guildId });
  }

  // The rest are keyed by their own ID and need a scan over the stored `guild_id`.
  for (const store of GuildFieldCacheEntityNames) {
    operations.push({
      type: "deleteWhere",
      store,
      predicate: (value) => isObject(value) && value.guild_id === guildId,
      guildId,
    });
  }
}

// An `update` of a cached message; a message the cache does not hold stays uncached.
function updateMessage(
  channelId: Snowflake,
  messageId: Snowflake,
  update: (message: APIMessage) => APIMessage,
): CacheOperation {
  return {
    type: "update",
    store: "messages",
    key: messageKey(channelId, messageId),
    update: (value) => update(value as APIMessage),
  };
}

// An `update` of a cached channel; a channel the cache does not hold stays uncached.
function patchChannel(channelId: Snowflake, fields: Record<string, unknown>): CacheOperation {
  return {
    type: "update",
    store: "channels",
    key: channelId,
    update: (value) => ({ ...(value as object), ...fields }),
  };
}

function withGuildId<Value extends object>(
  value: Value,
  guildId: Snowflake,
): Value & { guild_id: Snowflake } {
  return { ...value, guild_id: guildId };
}
