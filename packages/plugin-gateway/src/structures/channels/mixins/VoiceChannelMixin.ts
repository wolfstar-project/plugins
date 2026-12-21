import {
  PermissionFlagsBits,
  type ChannelType,
  type VideoQualityMode,
} from "discord-api-types/v10";
import { cacheRead, whenAll, type CacheRead } from "../../../util/cache.js";
import type { Channel } from "../Channel.js";
import { kData } from "../../Structure.js";
import { botPermissionsIn } from "./ChannelPermissionMixin.js";
import { editChannel } from "./edit.js";

type Data = {
  bitrate?: number;
  user_limit?: number;
  rtc_region?: string | null;
  video_quality_mode?: number;
};

export interface VoiceChannelMixin<Type extends ChannelType = ChannelType> extends Channel<Type> {}

/**
 * Adds the fields of voice and stage channels.
 */
export class VoiceChannelMixin<Type extends ChannelType = ChannelType> {
  public get bitrate(): number {
    return (this[kData] as Data).bitrate ?? 0;
  }

  /**
   * The user limit, `0` when unlimited.
   */
  public get userLimit(): number {
    return (this[kData] as Data).user_limit ?? 0;
  }

  /**
   * The voice region, `null` for automatic.
   */
  public get rtcRegion(): string | null {
    return (this[kData] as Data).rtc_region ?? null;
  }

  public get videoQualityMode(): number | null {
    return (this[kData] as Data).video_quality_mode ?? null;
  }

  /**
   * Whether the bot can join the channel, like discord.js's `BaseGuildVoiceChannel#joinable`: `ViewChannel` and
   * `Connect`. A timed out bot cannot, unless it is an administrator.
   *
   * @remarks
   * Unlike discord.js's `VoiceChannel#joinable`, it does not check that the channel is full: the cache has no index of
   * the voice states of a channel.
   *
   * @throws A `GatewayError`: `GuildUncachedMe` or `GuildUncached` on a cache miss.
   */
  public get joinable(): CacheRead<boolean> {
    return cacheRead(
      whenAll([botPermissionsIn(this)], ([{ me, permissions }]) => {
        if (!permissions.has(PermissionFlagsBits.ViewChannel)) return false;
        if (permissions.has(PermissionFlagsBits.Administrator, false)) return true;
        return !me.isCommunicationDisabled() && permissions.has(PermissionFlagsBits.Connect, false);
      }),
    );
  }

  public setBitrate(bitrate: number, reason?: string): Promise<this> {
    return editChannel(this, { bitrate, reason });
  }

  /**
   * Sets the user limit.
   *
   * @param userLimit The user limit, `0` for none.
   * @param reason The reason for the audit log.
   */
  public setUserLimit(userLimit: number, reason?: string): Promise<this> {
    return editChannel(this, { userLimit, reason });
  }

  /**
   * Sets the voice region.
   *
   * @param rtcRegion The region, `null` for automatic.
   * @param reason The reason for the audit log.
   */
  public setRTCRegion(rtcRegion: string | null, reason?: string): Promise<this> {
    return editChannel(this, { rtcRegion, reason });
  }

  public setVideoQualityMode(videoQualityMode: VideoQualityMode, reason?: string): Promise<this> {
    return editChannel(this, { videoQualityMode, reason });
  }
}
