import type {
  GatewayVoiceChannelEffectSendDispatchData,
  VoiceChannelEffectSendAnimationType,
} from "discord-api-types/v10";
import type { AnyChannel } from "../../managers/ChannelManager.js";
import { cachedChannel, cachedGuild } from "../../util/cache.js";
import { Emoji } from "../emojis/Emoji.js";
import type { Guild } from "../guilds/Guild.js";
import { kData, type kRelations, Structure } from "../Structure.js";

/**
 * The relations of a {@link VoiceChannelEffect}, resolved from the cache by the `voiceChannelEffectSend` event.
 */
export interface VoiceChannelEffectRelations {
  channel?: AnyChannel | null;
  guild?: Guild | null;
}

/**
 * An emoji reaction or a soundboard sound a user sends in a voice channel, carried by the `voiceChannelEffectSend`
 * event, like discord.js's `VoiceChannelEffect`.
 */
export class VoiceChannelEffect extends Structure<GatewayVoiceChannelEffectSendDispatchData> {
  declare public [kRelations]: VoiceChannelEffectRelations;

  /**
   * @param data The raw dispatch.
   * @param relations The channel and the guild as resolved from the cache.
   */
  public constructor(
    data: GatewayVoiceChannelEffectSendDispatchData,
    relations: VoiceChannelEffectRelations = {},
  ) {
    super(data, relations);
  }

  /**
   * The ID of the voice channel the effect was sent in.
   */
  public get channelId(): string {
    return this[kData].channel_id;
  }

  /**
   * The ID of the guild the effect was sent in.
   */
  public get guildId(): string {
    return this[kData].guild_id;
  }

  /**
   * The ID of the user who sent the effect.
   */
  public get userId(): string {
    return this[kData].user_id;
  }

  /**
   * The emoji sent, for emoji reactions and soundboard sounds with one.
   */
  public get emoji(): Emoji | null {
    const { emoji } = this[kData];
    return emoji ? new Emoji(emoji) : null;
  }

  /**
   * The type of the emoji animation, for emoji reactions.
   */
  public get animationType(): VoiceChannelEffectSendAnimationType | null {
    return this[kData].animation_type ?? null;
  }

  /**
   * The ID of the emoji animation, for emoji reactions.
   */
  public get animationId(): number | null {
    return this[kData].animation_id ?? null;
  }

  /**
   * The ID of the soundboard sound, for soundboard effects.
   */
  public get soundId(): string | number | null {
    return this[kData].sound_id ?? null;
  }

  /**
   * The volume of the soundboard sound, from 0 to 1, for soundboard effects.
   */
  public get soundVolume(): number | null {
    return this[kData].sound_volume ?? null;
  }

  /**
   * The voice channel the effect was sent in, from the cache: `null` when it is not cached.
   */
  public get channel(): AnyChannel | null {
    return this.lazyRelation("channel", (client) => cachedChannel(client, this[kData].channel_id));
  }

  /**
   * The guild the effect was sent in, from the cache: `null` when it is not cached.
   */
  public get guild(): Guild | null {
    return this.lazyRelation("guild", (client) => cachedGuild(client, this[kData].guild_id));
  }
}
