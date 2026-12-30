import { cachedChannel } from "../../util/cache.js";
import type { CacheEntityTypes } from "@wolfstar/plugin-cache";
import type { AnyThreadChannel } from "../../managers/ThreadManager.js";
import type { GuildMember } from "../guilds/GuildMember.js";
import type { User } from "../users/User.js";
import { kData, kPatch, kRelations, Structure } from "../Structure.js";
import { GatewayError } from "../../errors/GatewayError.js";
import { ThreadMemberFlagsBitField } from "../../util/flags.js";

/**
 * The relations of a {@link ThreadMember}, resolved from the cache by `client.threadMembers`.
 */
export interface ThreadMemberRelations {
  /**
   * The member of the thread's guild, when the payload included it or the cache holds it.
   */
  guildMember?: GuildMember | null;
  thread?: AnyThreadChannel | null;
  user?: User | null;
}

/**
 * A member of a thread: a user who joined it, or was added to it.
 */
export class ThreadMember extends Structure<CacheEntityTypes["threadMembers"]> {
  declare public [kRelations]: ThreadMemberRelations;

  protected override optimizeData(data: Partial<CacheEntityTypes["threadMembers"]>): void {
    this.optimizeTimestamp("join_timestamp", data.join_timestamp);
  }

  /**
   * @param data The raw thread member.
   * @param relations The guild member, thread, and user as resolved from the cache, by `client.threadMembers`.
   */
  public constructor(
    data: CacheEntityTypes["threadMembers"],
    relations: ThreadMemberRelations = {},
  ) {
    super(data, relations);
  }

  public override [kPatch](data: Readonly<Partial<CacheEntityTypes["threadMembers"]>>): this {
    if (data.member) this.dropRelations("guildMember");
    return super[kPatch](data);
  }

  /**
   * The ID of the user. Absent only from the thread member the gateway attaches to a thread payload for the bot.
   */
  public get id(): string | null {
    return this[kData].user_id ?? null;
  }

  public get threadId(): string | null {
    return this[kData].id ?? null;
  }

  /**
   * Whether the thread member is partial: built from its IDs alone for an event about an uncached thread member, see
   * `Partials.ThreadMember`. Only `id`, `threadId`, and `guildId` are reliable then, and {@link ThreadMember.fetch}
   * completes it.
   */
  public get partial(): boolean {
    return this[kData].flags === undefined;
  }

  /**
   * Fetches the thread member from the API and patches this structure with the result.
   */
  public async fetch(): Promise<this> {
    const { threadId, id } = this;
    if (!threadId || !id) throw new GatewayError("ThreadMemberIdsMissing", "fetched");
    const member = await this.client.threadMembers.fetch(threadId, id, { force: true });
    return this[kPatch](member.toJSON());
  }

  public get joinedTimestamp(): number {
    return this.optimizedTimestamp("join_timestamp")!;
  }

  public get joinedAt(): Date {
    return new Date(this.joinedTimestamp);
  }

  /**
   * The thread member's notification flags.
   */
  public get flags(): Readonly<ThreadMemberFlagsBitField> {
    return new ThreadMemberFlagsBitField(this[kData].flags ?? 0).freeze();
  }

  /**
   * The member of the thread's guild, when known.
   */
  public get guildMember(): GuildMember | null {
    return this[kRelations].guildMember ?? null;
  }

  /**
   * The thread, from the cache, like discord.js's `ThreadMember#thread`. `null` when it is not cached, or when the
   * cache is asynchronous.
   */
  public get thread(): AnyThreadChannel | null {
    return this.lazyRelation(
      "thread",
      (client) => cachedChannel(client, this.threadId) as AnyThreadChannel | undefined,
    );
  }

  /**
   * The user, from the cache, like discord.js's `ThreadMember#user`, else the user of the guild member.
   */
  public get user(): User | null {
    return this[kRelations].user ?? this.guildMember?.user ?? null;
  }

  /**
   * Removes the member from the thread.
   */
  public async remove(): Promise<this> {
    const { id, threadId } = this;
    if (!id || !threadId) throw new GatewayError("ThreadMemberIdsMissing", "removed");
    await this.client.threadMembers.remove(threadId, id);
    return this;
  }
}
