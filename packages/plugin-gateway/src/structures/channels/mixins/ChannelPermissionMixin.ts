import { ChannelType, PermissionFlagsBits, type APIOverwrite } from "discord-api-types/v10";
import type { Channel } from "../Channel.js";
import { kData, kPatch, lazyRelation } from "../../Structure.js";
import {
  cachedChannel,
  cacheRead,
  peekCache,
  whenAll,
  type CacheRead,
} from "../../../util/cache.js";
import type { AnyChannel } from "../../../managers/ChannelManager.js";
import type { PermissionOverwrites } from "../PermissionOverwrites.js";
import type { SetPositionOptions } from "../../../managers/GuildChannelManager.js";
import { PermissionOverwriteManager } from "../../../managers/PermissionOverwriteManager.js";
import type { IdResolvable } from "../../../util/channels.js";
import {
  cachedMePermissionsIn,
  computeChannelPermissions,
  computeGuildPermissions,
  computeTargetPermissions,
  computeCachedTargetPermissions,
  requireGuild,
} from "../../../util/permissions.js";
import { PermissionsBitField } from "../../../util/PermissionsBitField.js";
import type { GuildMember } from "../../guilds/GuildMember.js";
import type { Role } from "../../guilds/Role.js";
import { editChannel } from "./edit.js";
import { GatewayError } from "../../../errors/GatewayError.js";

type Data = {
  guild_id?: string;
  parent_id?: string | null;
  position?: number;
  permission_overwrites?: APIOverwrite[];
};

// Whether two channels have the same permission overwrites, in any order.
export function sameOverwrites(channel: Data, parent: Data): boolean {
  const own = channel.permission_overwrites ?? [];
  const theirs = parent.permission_overwrites ?? [];
  return (
    own.length === theirs.length &&
    own.every((overwrite) =>
      theirs.some(
        (other) =>
          other.id === overwrite.id &&
          other.type === overwrite.type &&
          other.allow === overwrite.allow &&
          other.deny === overwrite.deny,
      ),
    )
  );
}

/**
 * The overwrites of a channel that apply to a member, see {@link ChannelPermissionMixin.overwritesFor}.
 */
export interface MemberOverwrites {
  /**
   * The overwrite of `@everyone`.
   */
  everyone: PermissionOverwrites | undefined;
  /**
   * The overwrites of the member's roles.
   */
  roles: PermissionOverwrites[];
  /**
   * The overwrite of the member.
   */
  member: PermissionOverwrites | undefined;
}

/**
 * The ID of a guild channel's guild.
 *
 * @throws A `GatewayError` (`ChannelGuildUnknown`) when the channel's data has none.
 * @internal
 */
export function requireChannelGuildId(channel: { readonly id: string }): string {
  const { guild_id: guildId } = dataOf(channel);
  if (!guildId) throw new GatewayError("ChannelGuildUnknown", channel.id);
  return guildId;
}

/**
 * The bot's member and its permissions in a guild channel, in the parent of a thread, from the cache alone.
 *
 * @internal
 */
export function botPermissionsIn(channel: { readonly id: string }) {
  return cachedMePermissionsIn(channel as unknown as AnyChannel, requireChannelGuildId(channel));
}

function overwritesOf(channel: { readonly id: string }): APIOverwrite[] {
  return dataOf(channel).permission_overwrites ?? [];
}

// The raw data of a channel structure, whose `kData` is protected.
function dataOf(channel: { readonly id: string }): Data {
  return (channel as unknown as { [kData]: Data })[kData];
}

export interface ChannelPermissionMixin<
  Type extends ChannelType = ChannelType,
> extends Channel<Type> {}

/**
 * Adds the position and permission overwrites of guild channels other than threads.
 */
export class ChannelPermissionMixin<Type extends ChannelType = ChannelType> {
  public get position(): number {
    return (this[kData] as Data).position ?? 0;
  }

  /**
   * The permission overwrites of the channel.
   */
  public get permissionOverwrites(): PermissionOverwriteManager {
    const data = this[kData] as Data;
    return new PermissionOverwriteManager(
      this.client,
      this.id,
      data.guild_id ?? null,
      data.permission_overwrites ?? [],
      this as never,
    );
  }

  /**
   * Whether the channel's overwrites are the same as its category's, like discord.js's
   * `GuildChannel#permissionsLocked`: `null` when it has no category, or when the category is not in a synchronous cache (see
   * {@link ChannelPermissionMixin.fetchPermissionsLocked}).
   */
  public get permissionsLocked(): boolean | null {
    const parent = lazyRelation<{ toJSON(): unknown }>(this, "parent", (client) =>
      cachedChannel(client, (this[kData] as Data).parent_id),
    );
    if (!parent) return null;
    return sameOverwrites(this[kData] as Data, parent.toJSON() as Data);
  }

  /**
   * Moves the channel among the channels it is sorted with, like discord.js's `GuildChannel#setPosition`.
   *
   * @param position The index to move it to among them, or the offset to move it by with `relative`.
   * @param options Whether the position is relative, and the reason for the audit log.
   */
  public async setPosition(position: number, options: SetPositionOptions = {}): Promise<this> {
    const { guild_id: guildId } = this[kData] as Data;
    if (!guildId) throw new GatewayError("ChannelGuildUnknown", this.id);

    const moved = await this.client.guilds
      .channels(guildId)
      .setPosition(this.id, position, options);
    return this[kPatch]({ position: (moved.toJSON() as Data).position } as never);
  }

  /**
   * Moves the channel into a category, or out of its category.
   *
   * @param parent The category, `null` to move the channel out.
   * @param options Whether to copy the category's overwrites (the default), and the reason for the audit log.
   */
  public setParent(
    parent: IdResolvable | null,
    options: { lockPermissions?: boolean; reason?: string } = {},
  ): Promise<this> {
    return editChannel(this, {
      parent,
      lockPermissions: options.lockPermissions ?? true,
      reason: options.reason,
    });
  }

  public setNSFW(nsfw = true, reason?: string): Promise<this> {
    return editChannel(this, { nsfw, reason });
  }

  /**
   * Replaces the channel's overwrites with its category's.
   *
   * @param reason The reason for the audit log.
   */
  public lockPermissions(reason?: string): Promise<this> {
    if (!(this[kData] as Data).parent_id) {
      throw new GatewayError("GuildChannelOrphan", this.id);
    }

    return editChannel(this, { lockPermissions: true, reason });
  }

  /**
   * Fetches whether the channel's overwrites are the same as its category's. `null` without a category.
   *
   * @deprecated Use {@link ChannelPermissionMixin.permissionsLocked}. When the category may be missing from the cache,
   * fetch it first (`client.channels.fetch(channel.parentId)`), then read the getter.
   */
  public async fetchPermissionsLocked(): Promise<boolean | null> {
    const { parent_id: parentId } = this[kData] as Data;
    if (!parentId) return null;

    const parent = (await this.client.channels.fetch(parentId)).toJSON() as Data;
    return sameOverwrites(this[kData] as Data, parent);
  }

  /**
   * The permissions of a member or role in the channel, like discord.js's `GuildChannel#permissionsFor`: their guild
   * permissions with the channel's overwrites applied, read from the cache.
   *
   * @param target A member, a role, or the ID of a cached member.
   * @throws A `GatewayError`: `GuildMemberUncached` or `GuildUncached` on a miss.
   */
  public permissionsFor(
    target: GuildMember | Role | string,
  ): CacheRead<Readonly<PermissionsBitField>> {
    const { guild_id: guildId, permission_overwrites: overwrites = [] } = this[kData] as Data;
    if (!guildId) throw new GatewayError("ChannelGuildUnknown", this.id);
    return cacheRead(computeCachedTargetPermissions(guildId, overwrites, target, this.client));
  }

  /**
   * Whether the bot can see the channel, like discord.js's `GuildChannel#viewable`.
   *
   * @throws A `GatewayError`: `GuildUncachedMe` or `GuildUncached` on a cache miss.
   */
  public get viewable(): CacheRead<boolean> {
    return cacheRead(
      whenAll([botPermissionsIn(this)], ([{ permissions }]) =>
        permissions.has(PermissionFlagsBits.ViewChannel),
      ),
    );
  }

  /**
   * Whether the bot can manage the channel, like discord.js's `GuildChannel#manageable`: `ViewChannel` and
   * `ManageChannels`, plus `Connect` for a voice channel. A timed out bot cannot, unless it is an administrator.
   *
   * @throws A `GatewayError`: `GuildUncachedMe` or `GuildUncached` on a cache miss.
   */
  public get manageable(): CacheRead<boolean> {
    return cacheRead(
      whenAll([botPermissionsIn(this)], ([{ me, permissions }]) => {
        if (permissions.has(PermissionFlagsBits.Administrator, false)) return true;
        if (me.isCommunicationDisabled()) return false;

        const base = PermissionFlagsBits.ViewChannel | PermissionFlagsBits.ManageChannels;
        const voice =
          this.type === ChannelType.GuildVoice || this.type === ChannelType.GuildStageVoice;
        return permissions.has(voice ? base | PermissionFlagsBits.Connect : base, false);
      }),
    );
  }

  /**
   * Whether the bot can delete the channel, like discord.js's `GuildChannel#deletable`: it is
   * {@link ChannelPermissionMixin.manageable}, and it is neither the rules channel nor the public updates channel.
   *
   * @throws A `GatewayError`: `GuildUncachedMe` or `GuildUncached` on a cache miss.
   */
  public get deletable(): CacheRead<boolean> {
    return cacheRead(
      whenAll(
        [
          requireGuild(this.client, requireChannelGuildId(this)),
          this.manageable as boolean | Promise<boolean>,
        ],
        ([guild, manageable]) =>
          manageable &&
          guild.rulesChannelId !== this.id &&
          guild.publicUpdatesChannelId !== this.id,
      ),
    );
  }

  /**
   * The overwrites of the channel that apply to a member, like discord.js's `GuildChannel#overwritesFor`.
   *
   * @param member The member.
   */
  public overwritesFor(member: GuildMember): MemberOverwrites {
    const guildId = requireChannelGuildId(this);
    const roleIds = new Set(member.roleIds);
    const result: MemberOverwrites = { everyone: undefined, roles: [], member: undefined };
    for (const overwrite of this.permissionOverwrites.cache) {
      if (overwrite.id === guildId) result.everyone = overwrite;
      else if (roleIds.has(overwrite.id!)) result.roles.push(overwrite);
      else if (overwrite.id === member.id) result.member = overwrite;
    }

    return result;
  }

  /**
   * The permissions of a member in the channel, like discord.js's `GuildChannel#memberPermissions`: their roles'
   * permissions with the channel's overwrites applied, read from the cache.
   *
   * @param member The member.
   * @param checkAdmin Whether the owner and administrators get every permission.
   * @throws A `GatewayError`: `GuildUncached` on a cache miss.
   */
  public memberPermissions(
    member: GuildMember,
    checkAdmin: boolean,
  ): CacheRead<Readonly<PermissionsBitField>> {
    const guildId = requireChannelGuildId(this);
    const { id: userId } = member;
    if (userId === null) throw new GatewayError("GuildMemberUserUnknown");

    return cacheRead(
      whenAll([requireGuild(this.client, guildId), member.roles.cache], ([guild, roles]) =>
        computeChannelPermissions(
          computeGuildPermissions({
            guildId,
            ownerId: guild.ownerId,
            userId,
            memberRoleIds: member.roleIds,
            roles: roles.map((role) => role.toJSON()),
            checkAdmin,
          }),
          { guildId, userId, roleIds: member.roleIds, overwrites: overwritesOf(this), checkAdmin },
        ),
      ),
    );
  }

  /**
   * The permissions of a role in the channel, like discord.js's `GuildChannel#rolePermissions`: its permissions and
   * `@everyone`'s, with the `@everyone` and role overwrites applied. A missing `@everyone` grants nothing.
   *
   * @param role The role.
   * @param checkAdmin Whether an administrator role gets every permission.
   */
  public rolePermissions(
    role: Role,
    checkAdmin: boolean,
  ): CacheRead<Readonly<PermissionsBitField>> {
    const guildId = requireChannelGuildId(this);
    const { roles } = this.client;
    return cacheRead(
      whenAll([peekCache(roles.cache, roles.resolveKey(guildId, guildId))], ([everyone]) =>
        computeChannelPermissions(
          new PermissionsBitField(
            role.permissions.bitField | (everyone?.permissions.bitField ?? 0n),
          ),
          { guildId, roleIds: [role.id], overwrites: overwritesOf(this), checkAdmin },
        ),
      ),
    );
  }

  /**
   * Fetches the permissions of a member or role in the channel: their guild permissions with the channel's overwrites
   * applied. discord.js: `channel.permissionsFor(memberOrRole)`.
   *
   * @param target A member, a role, or the ID of a member.
   *
   * @deprecated Use {@link ChannelPermissionMixin.permissionsFor}. When the guild or the member may be missing from the
   * cache, fetch them first (`client.guilds.fetch(guildId)`, `client.members.fetch(guildId, userId)`), then call the
   * method.
   */
  public async fetchPermissionsFor(
    target: GuildMember | Role | string,
  ): Promise<Readonly<PermissionsBitField>> {
    const { guild_id: guildId, permission_overwrites: overwrites = [] } = this[kData] as Data;
    if (!guildId) throw new GatewayError("ChannelGuildUnknown", this.id);
    return computeTargetPermissions(guildId, overwrites, target);
  }
}
