import type { APIEmoji } from "discord-api-types/v10";
import { kData } from "../Structure.js";
import { Emoji } from "./Emoji.js";

/**
 * The raw data of a {@link GuildPreviewEmoji}: an emoji of a guild preview, with the guild's ID.
 */
export type GuildPreviewEmojiData = APIEmoji & { id: string; guild_id: string };

/**
 * An emoji of a guild preview, like discord.js's `GuildPreviewEmoji`. The bot may not be in the guild, so it has the
 * IDs of its roles rather than a role manager, and no actions.
 */
export class GuildPreviewEmoji extends Emoji<GuildPreviewEmojiData> {
  public override get id(): string {
    return this[kData].id;
  }

  /**
   * The ID of the guild the emoji belongs to.
   */
  public get guildId(): string {
    return this[kData].guild_id;
  }

  /**
   * The IDs of the roles allowed to use the emoji, empty when every member can.
   */
  public get roles(): readonly string[] {
    return this[kData].roles ?? [];
  }

  public override get managed(): boolean {
    return this[kData].managed ?? false;
  }

  public get requiresColons(): boolean {
    return this[kData].require_colons ?? true;
  }

  public override get available(): boolean {
    return this[kData].available ?? true;
  }
}
