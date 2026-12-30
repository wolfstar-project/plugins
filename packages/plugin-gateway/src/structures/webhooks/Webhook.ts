import { cachedChannel, cachedGuild } from "../../util/cache.js";
import type { ImageURLOptions } from "@discordjs/rest";
import { Webhook as BaseWebhook } from "@discordjs/structures";
import { WebhookType, type APIWebhook } from "discord-api-types/v10";
import type { AnyChannel } from "../../managers/ChannelManager.js";
import type { WebhookEditOptions } from "../../managers/WebhookManager.js";
import { cdn } from "../../util/cdn.js";
import type { Guild } from "../guilds/Guild.js";
import { Mixin, type MixinTypes } from "../Mixin.js";
import {
  initStructure,
  kData,
  kPatch,
  kRelations,
  snowflakeTimestamp,
  StructureMixin,
} from "../Structure.js";
import { User } from "../users/User.js";
import { WebhookMixin } from "./WebhookMixin.js";

/**
 * The relations of a {@link Webhook}, resolved from the cache by `client.webhooks`.
 */
export interface WebhookRelations {
  guild?: Guild | null;
  channel?: AnyChannel | null;
  sourceGuild?: Guild | null;
  sourceChannel?: AnyChannel | null;
  owner?: User;
}

export interface Webhook
  extends StructureMixin<APIWebhook, WebhookRelations>, MixinTypes<BaseWebhook, [WebhookMixin]> {}

/**
 * A webhook, an incoming one posting to a channel, a channel follower, or an application's: `@discordjs/structures`'
 * `Webhook`, with its owner, source, and URLs, and actions through the client.
 *
 * @remarks
 * `token` is only set for incoming webhooks, and only their creator (or the guild's managers) see it.
 */
export class Webhook extends BaseWebhook {
  /**
   * @param data The raw webhook.
   * @param relations The related structures, resolved from the cache.
   */
  public constructor(data: APIWebhook, relations: object = {}) {
    super(data);
    initStructure(this, data, relations);
  }

  declare public [kRelations]: WebhookRelations;

  public override get guildId(): string | null {
    return this[kData].guild_id ?? null;
  }

  /**
   * The guild of the webhook, from the cache, like discord.js's `Webhook#guild`: `null` when it is not cached.
   */
  public get guild(): Guild | null {
    return this.lazyRelation("guild", (client) => cachedGuild(client, this[kData].guild_id));
  }

  /**
   * The channel the webhook posts to, from the cache: `null` when it is not cached.
   */
  public get channel(): AnyChannel | null {
    return this.lazyRelation("channel", (client) => cachedChannel(client, this[kData].channel_id));
  }

  /**
   * The user who created the webhook, from the cache, else from the payload.
   */
  public get owner(): User | null {
    const { user } = this[kData];
    return this[kRelations].owner ?? (user ? new User(user) : null);
  }

  /**
   * The guild a channel follower webhook posts from: the cached guild, else the partial one of the payload.
   */
  public get sourceGuild(): Guild | NonNullable<APIWebhook["source_guild"]> | null {
    return this[kRelations].sourceGuild ?? this[kData].source_guild ?? null;
  }

  /**
   * The channel a channel follower webhook posts from: the cached channel, else the partial one of the payload.
   */
  public get sourceChannel(): AnyChannel | NonNullable<APIWebhook["source_channel"]> | null {
    return this[kRelations].sourceChannel ?? this[kData].source_channel ?? null;
  }

  /**
   * The URL to post to, for webhooks with a token: the one Discord sent, or one built from the token.
   */
  public override get url(): string | undefined {
    const { token } = this;
    return (
      this[kData].url ??
      (token ? `https://discord.com/api/webhooks/${this.id}/${token}` : undefined)
    );
  }

  public override get createdTimestamp(): number {
    return snowflakeTimestamp(this.id);
  }

  public get createdAt() {
    return new Date(this.createdTimestamp);
  }

  public avatarURL(options?: Readonly<ImageURLOptions>): string | null {
    const { avatar } = this;
    return avatar ? cdn.avatar(this.id, avatar, options) : null;
  }

  public isIncoming(): boolean {
    return this.type === WebhookType.Incoming;
  }

  /**
   * Whether a user, not an application, created the webhook, like discord.js's `Webhook#isUserCreated`: it is an
   * incoming webhook whose owner is not a bot.
   */
  public isUserCreated(): boolean {
    const { owner } = this;
    return this.isIncoming() && owner !== null && !owner.bot;
  }

  public isChannelFollower(): boolean {
    return this.type === WebhookType.ChannelFollower;
  }

  public isApplicationCreated(): boolean {
    return this.type === WebhookType.Application;
  }

  /**
   * Edits the webhook, with its token when it has one (then it cannot be moved to another channel).
   *
   * @param options The fields to edit, and the reason for the audit log.
   */
  public async edit(options: WebhookEditOptions): Promise<this> {
    const token = options.channel === undefined ? this.token : undefined;
    const webhook = await this.client.webhooks.edit(this.id, options, token);
    return this[kPatch](webhook.toJSON());
  }

  /**
   * Deletes the webhook.
   *
   * @param reason The reason for the audit log.
   */
  public async delete(reason?: string): Promise<this> {
    await this.client.webhooks.delete(this.id, { token: this.token, reason });
    return this;
  }
}

Mixin(Webhook, [StructureMixin, WebhookMixin]);
