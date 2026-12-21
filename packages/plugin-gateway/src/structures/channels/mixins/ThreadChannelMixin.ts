import { ChannelType, PermissionFlagsBits } from "discord-api-types/v10";
import { cacheRead, whenAll, type CacheRead } from "../../../util/cache.js";
import type { Awaitable } from "@wolfstar/plugin-cache";
import { botPermissionsIn } from "./ChannelPermissionMixin.js";
import type { Channel, ChannelDataType } from "../Channel.js";
import type { ThreadAutoArchiveDuration } from "discord-api-types/v10";
import { ThreadChannelMemberManager } from "../../../managers/ThreadChannelMemberManager.js";
import type { Message } from "../../messages/Message.js";
import type { ThreadMember } from "../ThreadMember.js";
import { kData, kRelations } from "../../Structure.js";
import { editChannel } from "./edit.js";
import type { APIThreadMetadata } from "discord-api-types/v10";
import { GatewayError } from "../../../errors/GatewayError.js";

type Data = {
  parent_id?: string | null;
  owner_id?: string;
  thread_metadata?: APIThreadMetadata;
  message_count?: number;
  member_count?: number;
  member?: object;
};
const kArchiveTimestamp: unique symbol = Symbol.for(
  "wolfstar.structures.archiveTimestamp",
) as never;

/**
 * What the thread permission getters read: the bot's permissions in the parent channel, and the thread's state.
 */
interface ThreadAccess {
  can(permission: bigint): boolean;
  administrator: boolean;
  timedOut: boolean;
  archived: boolean;
  locked: boolean;
  joined: boolean;
  private: boolean;
}

function threadManageable(access: ThreadAccess): boolean {
  return (
    access.administrator || (!access.timedOut && access.can(PermissionFlagsBits.ManageThreads))
  );
}

function threadSendable(access: ThreadAccess): boolean {
  if (access.administrator) return true;
  const manageable = threadManageable(access);
  return (
    !(access.archived && access.locked && !manageable) &&
    (!access.private || access.joined || manageable) &&
    access.can(PermissionFlagsBits.SendMessagesInThreads) &&
    !access.timedOut
  );
}

export interface ThreadChannelMixin<Type extends ChannelType = ChannelType> extends Channel<Type> {}

/**
 * Adds the metadata of threads.
 */
export class ThreadChannelMixin<Type extends ChannelType = ChannelType> {
  declare protected [kArchiveTimestamp]: number | null | undefined;

  public static optimizeData(this: Channel, data: Partial<ChannelDataType>): void {
    const metadata = (data as Data).thread_metadata;
    if (metadata !== undefined) {
      (this as ThreadChannelMixin)[kArchiveTimestamp] = metadata.archive_timestamp
        ? Date.parse(metadata.archive_timestamp)
        : null;
    }
  }

  public get archived(): boolean {
    return (this[kData] as Data).thread_metadata?.archived ?? false;
  }

  public get locked(): boolean {
    return (this[kData] as Data).thread_metadata?.locked ?? false;
  }

  public get archiveTimestamp(): number | null {
    return this[kArchiveTimestamp] ?? null;
  }

  /**
   * The minutes of inactivity after which the thread is archived.
   */
  /**
   * When the thread's archive status last changed, like discord.js's `ThreadChannel#archivedAt`.
   */
  public get archivedAt(): Date | null {
    const { archiveTimestamp } = this;
    return archiveTimestamp === null ? null : new Date(archiveTimestamp);
  }

  public get autoArchiveDuration(): number | null {
    return (this[kData] as Data).thread_metadata?.auto_archive_duration ?? null;
  }

  public get messageCount(): number {
    return (this[kData] as Data).message_count ?? 0;
  }

  public get memberCount(): number {
    return (this[kData] as Data).member_count ?? 0;
  }

  /**
   * Whether non-moderators can add members, for private threads.
   */
  public get invitable(): boolean | null {
    return (this[kData] as Data).thread_metadata?.invitable ?? null;
  }

  /**
   * Whether the bot is a member of the thread, like discord.js's `ThreadChannel#joined`: from the thread member cache
   * when the thread was built by a manager, else `true` when the payload carries the bot's thread member.
   *
   * @returns `null` when it cannot be told: no thread member cache, and no thread member in the payload.
   */
  public get joined(): boolean | null {
    return this[kRelations].joined ?? ((this[kData] as Data).member === undefined ? null : true);
  }

  /**
   * Whether the bot can see the thread, like discord.js's `ThreadChannel#viewable`: `ViewChannel` in the parent.
   *
   * @throws A `GatewayError`: `GuildUncachedMe`, `ChannelUncached` or `GuildUncached` on a cache miss.
   */
  public get viewable(): CacheRead<boolean> {
    return this.readAccess((access) => access.can(PermissionFlagsBits.ViewChannel));
  }

  /**
   * Whether the bot can manage the thread, like discord.js's `ThreadChannel#manageable`: `ManageThreads`. A timed out
   * bot cannot, unless it is an administrator. It throws like {@link ThreadChannelMixin.viewable}.
   */
  public get manageable(): CacheRead<boolean> {
    return this.readAccess(threadManageable);
  }

  /**
   * Whether the bot can edit the thread, like discord.js's `ThreadChannel#editable`: it started the thread (and joined
   * it, for a private one), or it is {@link ThreadChannelMixin.manageable}. It throws like
   * {@link ThreadChannelMixin.viewable}.
   */
  public get editable(): CacheRead<boolean> {
    const client = this.client;
    const ownsThread = (this[kData] as Data).owner_id === (client.user?.id ?? client.id);
    return this.readAccess(
      (access) => (ownsThread && (!access.private || access.joined)) || threadManageable(access),
    );
  }

  /**
   * Whether the bot can join the thread, like discord.js's `ThreadChannel#joinable`: it is not archived, the bot is
   * not a member, and it has `ViewChannel`, or `ManageThreads` for a private thread. It throws like
   * {@link ThreadChannelMixin.viewable}.
   */
  public get joinable(): CacheRead<boolean> {
    return this.readAccess(
      (access) =>
        !access.archived &&
        !access.joined &&
        access.can(
          access.private ? PermissionFlagsBits.ManageThreads : PermissionFlagsBits.ViewChannel,
        ),
    );
  }

  /**
   * Whether the bot can send messages in the thread, like discord.js's `ThreadChannel#sendable`:
   * `SendMessagesInThreads`, `ManageThreads` for an archived and locked thread, and membership or `ManageThreads`
   * for a private one. A timed out bot cannot, unless it is an administrator. It throws like
   * {@link ThreadChannelMixin.viewable}.
   */
  public get sendable(): CacheRead<boolean> {
    return this.readAccess(threadSendable);
  }

  /**
   * Whether the bot can unarchive the thread, like discord.js's `ThreadChannel#unarchivable`: it is archived and
   * {@link ThreadChannelMixin.sendable}, and not locked unless the bot is {@link ThreadChannelMixin.manageable}. It
   * throws like {@link ThreadChannelMixin.viewable}.
   */
  public get unarchivable(): CacheRead<boolean> {
    return this.readAccess(
      (access) =>
        access.archived && threadSendable(access) && (!access.locked || threadManageable(access)),
    );
  }

  /**
   * The members of the thread.
   */
  public get members(): ThreadChannelMemberManager {
    return new ThreadChannelMemberManager(this.client, this.id);
  }

  public setArchived(archived = true, reason?: string): Promise<this> {
    return editChannel(this, { archived, reason });
  }

  public setLocked(locked = true, reason?: string): Promise<this> {
    return editChannel(this, { locked, reason });
  }

  /**
   * Sets whether non-moderators can add members to the private thread.
   */
  public setInvitable(invitable = true, reason?: string): Promise<this> {
    return editChannel(this, { invitable, reason });
  }

  public setAutoArchiveDuration(
    autoArchiveDuration: ThreadAutoArchiveDuration,
    reason?: string,
  ): Promise<this> {
    return editChannel(this, { autoArchiveDuration, reason });
  }

  /**
   * Joins the thread.
   */
  public async join(): Promise<this> {
    await this.client.threadMembers.add(this.id);
    return this;
  }

  /**
   * Leaves the thread.
   */
  public async leave(): Promise<this> {
    await this.client.threadMembers.remove(this.id);
    return this;
  }

  /**
   * Fetches the message the thread was started from, in its parent channel. Its ID is the thread's.
   */
  public fetchStarterMessage(): Promise<Message> {
    const { parent_id: parentId } = this[kData] as Data;
    if (!parentId) throw new GatewayError("ThreadParentUnknown", this.id);
    return this.client.messages.fetch(parentId, this.id);
  }

  /**
   * Fetches the thread member of the thread's owner.
   */
  public fetchOwner(): Promise<ThreadMember> {
    const { owner_id: ownerId } = this[kData] as Data;
    if (!ownerId) throw new GatewayError("ThreadOwnerUnknown", this.id);
    return this.client.threadMembers.fetch(this.id, ownerId);
  }

  // Reads the bot's permissions in the parent channel and the thread's state, then decides.
  private readAccess(decide: (access: ThreadAccess) => boolean): CacheRead<boolean> {
    const access: Awaitable<boolean> = whenAll([botPermissionsIn(this)], ([{ me, permissions }]) =>
      decide({
        can: (permission) => permissions.has(permission, false),
        administrator: permissions.has(PermissionFlagsBits.Administrator, false),
        timedOut: me.isCommunicationDisabled(),
        archived: this.archived,
        locked: this.locked,
        joined: this.joined === true,
        private: this.type === ChannelType.PrivateThread,
      }),
    );
    return cacheRead(access);
  }
}
