import {
  CloseCodes,
  DefaultWebSocketManagerOptions,
  WebSocketManager,
  WebSocketShardEvents,
  WebSocketShardStatus,
  type OptionalWebSocketManagerOptions,
  type SessionInfo,
  type ShardRange,
} from "@discordjs/ws";
import { Client as DiscordCoreClient, type API } from "@discordjs/core";
import { DefaultRestOptions, makeURLSearchParams, type REST } from "@discordjs/rest";
import { Client, container, type ClientOptions } from "@wolfstar/http-framework";
import {
  applyGatewayDispatch,
  createCache,
  isIterableCache,
  MemoryEntityCache,
  type Awaitable,
  type Cache as EntityCaches,
  type CacheEntityName,
  type CacheFactory,
  type CachePolicies,
  type CachePolicy,
  type EntityCache,
  type GatewaySessionStore,
} from "@wolfstar/plugin-cache";
import {
  GatewayDispatchEvents,
  GatewayIntentBits,
  GatewayOpcodes,
  OAuth2Scopes,
  Routes,
  type APIUser,
  type APIVoiceRegion,
  type GatewayDispatchPayload,
  type GatewayReadyDispatchData,
} from "discord-api-types/v10";
import { ChannelManager } from "./managers/ChannelManager.js";
import { GuildManager } from "./managers/GuildManager.js";
import { GuildMemberManager } from "./managers/GuildMemberManager.js";
import { MessageManager } from "./managers/MessageManager.js";
import { RoleManager } from "./managers/RoleManager.js";
import { SoundboardSound } from "./structures/soundboards/SoundboardSound.js";
import { WebhookManager } from "./managers/WebhookManager.js";
import { GuildTemplateManager } from "./managers/GuildTemplateManager.js";
import { VoiceStateManager } from "./managers/VoiceStateManager.js";
import { PresenceManager } from "./managers/PresenceManager.js";
import { ThreadManager } from "./managers/ThreadManager.js";
import { ThreadMemberManager } from "./managers/ThreadMemberManager.js";
import { UserManager } from "./managers/UserManager.js";
import type { BaseInvite } from "./structures/invites/BaseInvite.js";
import { ClientApplication } from "./structures/applications/ClientApplication.js";
import { ClientUser } from "./structures/users/ClientUser.js";
import { createInvite } from "./structures/invites/GroupDMInvite.js";
import { bindClient, type StructureMixin } from "./structures/Structure.js";
import { Sticker } from "./structures/stickers/Sticker.js";
import type { Webhook } from "./structures/webhooks/Webhook.js";
import type { GuildTemplate } from "./structures/guilds/GuildTemplate.js";
import { Widget } from "./structures/guilds/Widget.js";
import { StickerPack } from "./structures/stickers/StickerPack.js";
import { ActionsManager } from "./actions/Action.js";
import { dispatchPartition, DispatchQueue, type DispatchQueueStats } from "./util/DispatchQueue.js";
import { resolveInviteCode } from "./util/DataResolver.js";
import { DispatchStateCodecs } from "./util/dispatchState.js";
import { emitAndWait } from "./util/emitAndWait.js";
import { DispatchTimeoutError } from "./util/errors.js";
import type { GatewayClientMessageDefaults } from "./structures/messages/MessagePayload.js";
import type { Partials } from "./util/Partials.js";
import { GatewaySessionMirror } from "./util/sessions.js";
import { GatewayTypeError } from "./errors/GatewayError.js";
import type { GuildPreview } from "./structures/guilds/GuildPreview.js";
import { resolveId, type IdResolvable } from "./util/channels.js";
import { PermissionsBitField, type PermissionResolvable } from "./util/PermissionsBitField.js";
import {
  isPromiseLike,
  refreshRelations,
  type Cache,
  type CacheConstructor,
  type CacheEntityOptions,
  type StructureCreator,
} from "./util/cache.js";
import { CollectionCache } from "./util/CollectionCache.js";
import { EntityStoreCache } from "./util/EntityStoreCache.js";
import { ManagedEntityNames, managerOf, type ManagedEntityName } from "./util/entityManagers.js";
import type { CacheErrorContext } from "./util/events.js";
import { NullCache } from "./util/NullCache.js";
import { Sweepers, type SweeperOptions } from "./util/Sweepers.js";
import { createStructureStoreAdapter } from "./util/StructureStoreAdapter.js";

export interface GatewayClientOptions extends ClientOptions, GatewayClientMessageDefaults {
  /**
   * The gateway intents to identify with, e.g. `GatewayIntentBits.Guilds | GatewayIntentBits.GuildMessages`.
   */
  intents: GatewayIntentBits | number;
  /**
   * The total number of shards across every process, `null` to use the amount recommended by Discord.
   *
   * @default null
   */
  shardCount?: number | null;
  /**
   * The IDs of the shards this client manages, `null` to manage all of them.
   *
   * @default null
   */
  shardIds?: number[] | ShardRange | null;
  /**
   * Builds the cache of each entity, the one its managers expose as `manager.cache`: the `cacheConstructor` of the
   * discord.js RFC #11426. The caches hold structure instances, which dispatches patch in place.
   *
   * @remarks
   * The class is instantiated once per entity with `(creator, name, options)`, see {@link CacheConstructor}:
   * `options` carries `keyOf`, the key of raw data, which `add` must use since most entities are not keyed by their
   * `id`, `refresh`, to call on what `get` and `add` hand out so that relations are resolved again, and the entity's
   * {@link GatewayClientOptions.cacheOptions}. Extending {@link CollectionCache} is the recommended way.
   *
   * A cache that is not a `Map` cannot be enumerated: the dispatch cascades (`GUILD_DELETE`, `CHANNEL_DELETE`), the
   * reconciliation on `READY`, the emoji and sticker diff events, and `listCached` do not work with it.
   *
   * It cannot be combined with {@link GatewayClientOptions.cache} or {@link GatewayClientOptions.makeCache}, which
   * back the managers with raw `@wolfstar/plugin-cache` stores instead: passing both throws. `cache: null` wins over
   * it: nothing is cached, and the class is never instantiated.
   *
   * The structures of a cache of instances are built synchronously, so the caches their relations are read from
   * must be synchronous too.
   *
   * @default CollectionCache
   */
  cacheConstructor?: CacheConstructor;
  /**
   * The options of the cache of each entity, passed to {@link GatewayClientOptions.cacheConstructor} (the default
   * `CollectionCache` included) next to `keyOf` and `refresh`. `maxSize` bounds the amount of entries of an entity,
   * the oldest one being evicted first.
   *
   * @remarks
   * By default every received entity stays in memory until a dispatch removes it: this is what bounds it, next to
   * {@link GatewayClientOptions.policies} and `cache: null`.
   *
   * It only applies to caches built by a constructor. Like `cacheConstructor`, it cannot be combined with
   * {@link GatewayClientOptions.cache} or {@link GatewayClientOptions.makeCache}, whose stores have their own
   * bounds: passing both throws. With `cache: null` it is ignored.
   *
   * @example
   * ```typescript
   * // Keep the 1000 most recent messages, and no presence.
   * const client = new GatewayClient({
   *   intents,
   *   cacheOptions: { messages: { maxSize: 1_000 }, presences: { maxSize: 0 } },
   * });
   * ```
   *
   * @default undefined
   */
  cacheOptions?: Partial<Record<CacheEntityName, CacheEntityOptions>>;
  /**
   * Evicts entries from the caches of instances on a schedule, like discord.js's `sweepers` option: each entity has
   * its own sweeper, evicting what a `filter` selects or what outlived a `lifetime`, every `interval` seconds. See
   * {@link Sweepers}, whose methods sweep on demand, and {@link DefaultSweeperSettings}.
   *
   * @remarks
   * The timers do not keep the process alive, and stop on {@link GatewayClient.destroy}. A sweep that throws (e.g. a
   * filter) is reported through `cacheError`, and the next one runs as scheduled.
   *
   * It only applies to caches built by a constructor, the default included: like `cacheConstructor`, combining it with
   * {@link GatewayClientOptions.cache} or {@link GatewayClientOptions.makeCache} throws, their stores expire entries
   * with the `ttl` of {@link GatewayClientOptions.policies}. With `cache: null` it is ignored.
   *
   * @example
   * ```typescript
   * sweepers: {
   *   messages: { interval: 3_600, lifetime: 1_800 },
   *   users: { interval: 3_600, filter: () => (user) => user.bot },
   * }
   * ```
   *
   * @default undefined
   */
  sweepers?: SweeperOptions;
  /**
   * A `@wolfstar/plugin-cache` cache (in memory or Redis) whose raw stores back the managers, instead of the
   * in-memory caches of instances built by {@link GatewayClientOptions.cacheConstructor}: structures are then built
   * on every read. `null` disables caching: the managers' `cache.get` always answer `undefined`, update events
   * receive `null` as their previous state, and `fetch` always hits the API.
   *
   * @remarks
   * Every entity cache is optional: an entity kind the cache does not hold is simply not cached, see
   * `createInMemoryCache`'s `entities` option.
   *
   * @default undefined
   */
  cache?: EntityCaches | null;
  /**
   * Creates the raw `@wolfstar/plugin-cache` store of each entity kind, `null` or `undefined` not to cache it. Called
   * once per entity kind when the client is constructed, and takes precedence over
   * {@link GatewayClientOptions.cache}. Not to be confused with {@link GatewayClientOptions.cacheConstructor}, which
   * builds caches of structure instances.
   *
   * @example
   * ```typescript
   * import { MemoryEntityCache } from '@wolfstar/plugin-cache';
   *
   * // Cache guilds, channels, and roles only.
   * const client = new GatewayClient({
   *   intents,
   *   makeCache: (entity) => (['guilds', 'channels', 'roles'].includes(entity) ? new MemoryEntityCache() : null),
   * });
   * ```
   *
   * @default undefined
   */
  makeCache?: CacheFactory;
  /**
   * The policies deciding which entries get cached, and for how long, per entity kind, see `withPolicy`. They apply to
   * every write, from dispatches as well as from the managers: an entry its `filter` rejects is not cached, and the
   * entry already cached under its key is deleted.
   *
   * @remarks
   * `ttl` only applies to `@wolfstar/plugin-cache` stores ({@link GatewayClientOptions.cache},
   * {@link GatewayClientOptions.makeCache}): the caches of instances built by
   * {@link GatewayClientOptions.cacheConstructor}, the default included, have no per-entry time-to-live.
   *
   * @example
   * ```typescript
   * // Do not cache bots, and forget messages after an hour.
   * policies: { users: { filter: (user) => !user.bot }, messages: { ttl: () => 3_600_000 } }
   * ```
   *
   * @default undefined
   */
  policies?: CachePolicies;
  /**
   * What the managers do when a cache read or write fails, e.g. while Redis is unreachable. A `cacheError` event is
   * emitted either way.
   *
   * - `"miss"`: treat it as a cache miss, falling back to the API or to the data at hand.
   * - `"throw"`: reject with the error.
   *
   * @remarks
   * Dispatches follow {@link GatewayClientOptions.cacheFailure} instead.
   *
   * @default "miss"
   */
  cacheErrors?: "miss" | "throw";
  /**
   * Additional options for the underlying `@discordjs/ws` `WebSocketManager`, e.g. `compression` or
   * `initialPresence`.
   */
  gateway?: Partial<Omit<OptionalWebSocketManagerOptions, "token" | "shardCount" | "shardIds">>;
  /**
   * Where to keep the shards' sessions, e.g. `createRedisSessionStore` from `@wolfstar/plugin-cache`, so a restarted
   * process resumes them instead of identifying again: no identify quota spent, the dispatches missed meanwhile
   * replayed, and no `GUILD_CREATE` burst. Pair it with a persistent cache, since a resumed session does not refill an
   * empty one. Use {@link GatewayClient.destroy}'s `resumable` option to keep the sessions on a graceful shutdown.
   *
   * @remarks
   * The store is read once per shard when it first connects, then mirrored in memory, and written in the background
   * on every sequence change, see {@link GatewayClientOptions.sessionStoreTimeout}. Its failures are reported as
   * `GatewaySessionStoreError`s through the `error` event and never stop a shard: a failed read identifies.
   *
   * It replaces `gateway.retrieveSessionInfo` and `gateway.updateSessionInfo`, passing either alongside it throws.
   *
   * @default undefined
   */
  sessionStore?: GatewaySessionStore;
  /**
   * The time, in milliseconds, after which a shard stops waiting for {@link GatewayClientOptions.sessionStore} to read
   * its session, and identifies instead. `null` waits forever.
   *
   * @default 5_000
   */
  sessionStoreTimeout?: number | null;
  /**
   * What to do with a dispatch whose cache read or write fails, e.g. while Redis is unreachable. The error is always
   * reported through the `error` event (or the logger when nobody listens to it).
   *
   * - `"skip"`: drop the dispatch's event, so listeners never see state the cache does not hold.
   * - `"emitUncached"`: still emit the event, built from the payload alone, with `null` as the previous state.
   *
   * @default "skip"
   */
  cacheFailure?: "skip" | "emitUncached";
  /**
   * The time, in milliseconds, after which a dispatch still being processed is reported as a `DispatchTimeoutError`
   * through the `error` event. The dispatch is not cancelled. `null` disables the check.
   *
   * @default 30_000
   */
  dispatchTimeout?: number | null;
  /**
   * The structures to build partially when an event concerns one that is not cached, like discord.js's `partials`,
   * e.g. `[Partials.Message, Partials.User]`. See {@link Partials}.
   *
   * @default []
   */
  partials?: readonly Partials[];
  /**
   * How long, in milliseconds, the client waits for every guild `READY` listed as initially unavailable to become
   * available (its `GUILD_CREATE`) before emitting `clientReady` anyway, like discord.js's `waitGuildTimeout`.
   *
   * @remarks
   * It only bounds the wait on guild availability: `clientReady` still never fires before every shard this client
   * manages has connected, however long that takes, even past this timeout.
   *
   * Skipped (waits `0` ms) when `intents` does not include `GatewayIntentBits.Guilds`, since without it Discord never
   * sends the guilds' data, so no `GUILD_CREATE` for them ever arrives.
   *
   * @default 15_000
   */
  waitGuildTimeout?: number;
}

/** Options for loading pieces and starting both transports. */
export interface GatewayClientStartOptions {
  /** HTTP interaction server options. */
  listen: Client.ServerListenOptions;
  /** Piece loading options. */
  load?: Client.PieceLoadOptions;
}

/** Options for disconnecting the gateway shards. */
export interface GatewayClientDestroyOptions {
  /**
   * Whether to keep the shards' sessions resumable, for the next process to resume them (e.g. during a deploy): the
   * shards close with a code Discord does not invalidate the session on, and their sessions stay stored. Only
   * meaningful with {@link GatewayClientOptions.sessionStore}, or with `gateway.updateSessionInfo`.
   *
   * @default false
   */
  resumable?: boolean;
}

/**
 * The dispatch a {@link DispatchWrapper} wraps.
 */
export interface WrappedDispatch {
  /** The payload Discord sent. */
  payload: GatewayDispatchPayload;
  /** The gateway shard it came from. */
  shardId: number;
  /** The partition it is ordered in (`guild:<id>`, `channel:<id>`...), or `null` for one ordered by shard only. */
  partition: string | null;
}

/**
 * Wraps the processing of each dispatch, for code that has to run around it rather than react to an event: a tracing
 * span the cache and listener work becomes the child of, a timer, an `AsyncLocalStorage` store.
 *
 * @param dispatch The dispatch being processed.
 * @param run Processes it: writes it into the cache and emits its events. Call it exactly once and return (or await)
 * its promise. It rejects when the processing fails, which the client then reports as for any dispatch.
 */
export type DispatchWrapper = (
  dispatch: WrappedDispatch,
  run: () => Promise<void>,
) => Promise<void>;

/**
 * Runs at the end of {@link GatewayClient.destroy}, once the shards are disconnected and every dispatch is processed:
 * flushing what is left to export, such as traces, before the process exits.
 */
export type GatewayClientDestroyHook = () => unknown;

// Outside of the instance: plugins add them from `postInitialization`, which the base `Client` constructor runs before
// the fields of `GatewayClient` exist. See `addDispatchWrapper`: the first added is the outermost.
const dispatchWrappers = new WeakMap<GatewayClient, readonly DispatchWrapper[]>();
const destroyHooks = new WeakMap<GatewayClient, Set<GatewayClientDestroyHook>>();

/**
 * The options of {@link GatewayClient.generateInvite}, like discord.js's `InviteGenerationOptions`.
 */
export interface InviteGenerationOptions {
  /**
   * The scopes to request. They must include `bot` or `applications.commands`.
   */
  scopes: readonly OAuth2Scopes[];
  /**
   * The permissions to request. They need the `bot` scope.
   */
  permissions?: PermissionResolvable;
  /**
   * The guild to select by default.
   */
  guild?: IdResolvable;
  /**
   * Whether the user cannot change the selected guild.
   */
  disableGuildSelect?: boolean;
}

/**
 * A {@link Client} that, on top of serving HTTP interactions, connects to the Discord gateway, writes every dispatch
 * into its cache, and emits {@link GatewayEventMap} events carrying structures.
 *
 * @example
 * ```typescript
 * import { GatewayClient } from '@wolfstar/plugin-gateway';
 * import { createInMemoryCache } from '@wolfstar/plugin-cache';
 * import { GatewayIntentBits } from 'discord-api-types/v10';
 *
 * const client = new GatewayClient({
 *   intents: GatewayIntentBits.Guilds | GatewayIntentBits.GuildMessages,
 *   cache: createInMemoryCache(),
 * });
 *
 * client.on('messageCreate', (message) => console.log(`${message.author.username}: ${message.content}`));
 *
 * await client.start({ listen: { port: 8080 } });
 * ```
 */
export class GatewayClient extends Client {
  /**
   * The raw cache every dispatch is written into, if any: the `@wolfstar/plugin-cache` cache passed as
   * {@link GatewayClientOptions.cache}, or a raw view of the managers' caches of instances.
   */
  public readonly cache: EntityCaches | undefined;

  /**
   * The underlying `@discordjs/ws` manager, handling the shards' connections, resumes, and identify rate limits.
   */
  public readonly gateway: WebSocketManager;

  /**
   * The typed REST API every manager's calls go through, `@discordjs/core`'s `API` built from {@link GatewayClient.rest}.
   */
  public readonly api: API;

  /**
   * The discord.js core client, sharing this client's REST and gateway transports, like the RFC `next` `Client`'s
   * own `core`.
   *
   * @remarks
   * Kept protected: managers and structures reach its typed REST calls through {@link GatewayClient.api} instead, and
   * its gateway and REST manager are already {@link GatewayClient.gateway} and {@link GatewayClient.rest}. It is only
   * needed to build the discord.js core client's own event listeners, if this class ever wraps them.
   */
  protected readonly core: DiscordCoreClient;

  /** The actions that turn gateway dispatches into public client events. */
  public readonly actions: ActionsManager;

  /**
   * The bot user, set once the first shard receives `READY`.
   *
   * @remarks
   * A shard that resumes a stored session gets `RESUMED` instead of `READY`: the user is then restored from the cache,
   * or fetched from the API when the cache does not hold it. It can be stale until the next `USER_UPDATE`, and stays
   * `null` if neither source answers (the failure is reported through `error`).
   */
  public user: ClientUser | null = null;

  /**
   * The application of the bot, like discord.js's `Client#application`.
   *
   * @remarks
   * Unlike discord.js, it is never `null`: it is built from {@link GatewayClientOptions.clientId} when the client is,
   * so it exists before `READY` and without any gateway connection. It is then partial, see
   * {@link ClientApplication.partial}: `READY` patches the same instance with the application's flags, and
   * {@link ClientApplication.fetch} with the rest. It is kept on the client, not in the cache: it is a single small
   * object, and every process gets the same `READY`.
   */
  public readonly application: ClientApplication;

  public readonly users: UserManager;
  public readonly guilds: GuildManager;
  public readonly channels: ChannelManager;
  public readonly threads: ThreadManager;
  public readonly threadMembers: ThreadMemberManager;
  public readonly messages: MessageManager;
  public readonly members: GuildMemberManager;
  public readonly roles: RoleManager;
  public readonly webhooks: WebhookManager;
  public readonly templates: GuildTemplateManager;
  public readonly voiceStates: VoiceStateManager;
  public readonly presences: PresenceManager;

  /**
   * Evicts entries from the caches of instances, on the schedule of {@link GatewayClientOptions.sweepers} and on
   * demand, like discord.js's `Client#sweepers`.
   */
  public readonly sweepers: Sweepers;

  /**
   * What happens to a dispatch whose cache read or write fails, see {@link GatewayClientOptions.cacheFailure}.
   */
  public readonly cacheFailure: "skip" | "emitUncached";

  /**
   * What the managers do when a cache read or write fails, see {@link GatewayClientOptions.cacheErrors}.
   */
  public readonly cacheErrors: "miss" | "throw";

  /**
   * See {@link GatewayClientOptions.dispatchTimeout}.
   */
  public readonly dispatchTimeout: number | null;

  /**
   * The structures built partially for uncached entities, see {@link GatewayClientOptions.partials}.
   */
  public readonly partials: readonly Partials[];

  /**
   * See {@link GatewayClientOptions.waitGuildTimeout}.
   */
  public readonly waitGuildTimeout: number;

  /**
   * The timestamp the client last became ready, like discord.js's `Client#readyTimestamp`. `null` until
   * `clientReady` is first emitted, see {@link GatewayClient.clientReadyAt}.
   */
  public clientReadyTimestamp: number | null = null;

  // Dispatches of a guild are processed in order, so an asynchronous cache never reorders them, while different
  // guilds proceed concurrently.
  readonly #queue = new DispatchQueue();

  // How many forwarders of this client's dispatches are running, see `markDispatchesForwarded`.
  #dispatchForwarders = 0;

  // One cache per entity, shared by every manager of that entity.
  readonly #caches = new Map<CacheEntityName, Cache<any>>();

  // `null` when the managers view plugin-cache stores (or nothing) instead of caches built by a constructor.
  readonly #cacheConstructor: CacheConstructor | null;

  // The options of each entity's cache, for the constructor above.
  readonly #cacheOptions: Partial<Record<CacheEntityName, CacheEntityOptions>>;

  // The plugin-cache stores backing the managers, `undefined` with caches built by a constructor or without cache.
  readonly #stores: EntityCaches | undefined;

  // Whether every plugin-cache store answers synchronously: structures read their relations from any of them.
  readonly #storesSynchronous: boolean;

  // The policies of the caches of instances, which the managers write into without going through `client.cache`.
  // `undefined` with plugin-cache stores, which are wrapped by their policies already.
  readonly #policies: CachePolicies | undefined;

  readonly #shardCount: number | null;

  readonly #intents: number;

  // Resolved once from the options (or the environment) and kept private, rather than read again from `this.options`,
  // which the base client scrubs it from.
  readonly #token: string;

  // The guilds `READY` listed as initially unavailable, whose `GUILD_CREATE` or `GUILD_DELETE` the client waits for
  // before emitting `clientReady`, like discord.js's `Client#expectedGuilds`, by shard: a shard's new `READY` replaces
  // its own, so a guild the bot left between two of them is not waited for until `waitGuildTimeout`.
  readonly #expectedGuilds = new Map<number, Set<string>>();

  // The fallback timer emitting `clientReady` even with guilds still unavailable, like discord.js's own
  // `readyTimeout`. Cleared and rescheduled every time `#checkClientReady` runs short of triggering it.
  #clientReadyTimer: ReturnType<typeof setTimeout> | null = null;

  // The in-flight restore of `client.user` after a resume, shared by the shards resuming together.
  #userRestore: Promise<void> | null = null;

  #sessions: GatewaySessionMirror | null = null;

  // Set while a resumable `destroy` runs, see `sessionCallbacks`.
  #keepSessions = false;

  // The `destroy` in progress, which a concurrent call joins instead of changing `#keepSessions` under it.
  #destroying: Promise<void> | null = null;

  /**
   * The REST manager the gateway (for its gateway bot info) and every manager's API calls go through, like
   * discord.js's `Client#rest`.
   *
   * @remarks
   * A getter, because the base client declares `rest` as one since `@wolfstar/http-framework` 7.1. Older releases in
   * the peer range have no `rest` member and no `container` of their own.
   */
  public get rest(): REST {
    return (this as { container?: typeof container }).container?.rest ?? container.rest;
  }

  public constructor(options: GatewayClientOptions) {
    super(options);
    container.gatewayClient = this;

    // Asking for plugin-cache stores rules the caches of instances out, even when no entity ends up stored.
    const storeBacked = Boolean(options.cache || options.makeCache);
    if ((options.cacheConstructor || options.cacheOptions) && storeBacked) {
      throw new GatewayTypeError("ClientCacheConflict");
    }

    if (options.sweepers && storeBacked) {
      throw new GatewayTypeError("ClientSweepersConflict");
    }

    this.#cacheOptions = options.cacheOptions ?? {};
    const stores = resolveCache(options);
    this.#stores = stores;
    this.#storesSynchronous = Object.values(stores ?? {}).every(
      (store) => (store as EntityCache<unknown>).synchronous === true,
    );
    this.#cacheConstructor =
      options.cache === null || storeBacked ? null : (options.cacheConstructor ?? CollectionCache);
    this.#policies = this.#cacheConstructor ? options.policies : undefined;
    this.cacheErrors = options.cacheErrors ?? "miss";
    this.cacheFailure = options.cacheFailure ?? "skip";
    this.dispatchTimeout = options.dispatchTimeout === undefined ? 30_000 : options.dispatchTimeout;
    this.partials = Object.freeze([...(options.partials ?? [])]);
    this.waitGuildTimeout = options.waitGuildTimeout ?? 15_000;
    this.#shardCount = options.shardCount ?? null;
    this.#intents = Number(options.intents);
    // The base client validated it already, and scrubs it from `this.options`.
    this.#token = (options.discordToken ?? process.env.DISCORD_TOKEN)!;
    this.application = bindClient(new ClientApplication({ id: this.id }), this);
    this.users = new UserManager(this);
    this.guilds = new GuildManager(this);
    this.channels = new ChannelManager(this);
    this.threads = new ThreadManager(this);
    this.threadMembers = new ThreadMemberManager(this);
    this.messages = new MessageManager(this);
    this.members = new GuildMemberManager(this);
    this.roles = new RoleManager(this);
    this.webhooks = new WebhookManager(this);
    this.templates = new GuildTemplateManager(this);
    this.voiceStates = new VoiceStateManager(this);
    this.presences = new PresenceManager(this);
    this.cache = this.#cacheConstructor ? this.#createStructureStores(options.policies) : stores;
    this.sweepers = new Sweepers(this, this.#cacheConstructor ? options.sweepers : undefined);

    this.gateway = new WebSocketManager({
      ...options.gateway,
      ...this.sessionCallbacks(options),
      token: this.#token,
      intents: options.intents as GatewayIntentBits,
      rest: this.rest,
      shardCount: options.shardCount ?? null,
      shardIds: options.shardIds ?? null,
    });
    this.core = new DiscordCoreClient({ gateway: this.gateway, rest: this.rest });
    this.api = this.core.api;
    this.actions = new ActionsManager(this);

    this.gateway.on(WebSocketShardEvents.Dispatch, (payload, shardId) => {
      const partition = dispatchPartition(payload);
      void this.#queue.enqueue(shardId, partition, () =>
        this.runDispatch(payload, shardId, partition),
      );
    });
    this.gateway.on(WebSocketShardEvents.Resumed, (shardId) => {
      this.emit("shardResume", shardId);
      if (this.clientReadyTimestamp === null) void this.#readyAfterResume(shardId);
    });
    this.gateway.on(WebSocketShardEvents.Closed, (code, shardId) =>
      this.emit("shardClose", shardId, code),
    );
    this.gateway.on(WebSocketShardEvents.Error, (error, shardId) =>
      this.emit("shardError", error, shardId),
    );
    this.gateway.on(WebSocketShardEvents.Debug, (message, shardId) => {
      const line = `[Gateway] [Shard ${shardId}] ${message}`;
      this.logger.debug(line);
      this.emit("debug", line);
    });
  }

  /**
   * Connects every configured shard to the gateway.
   */
  public async connect(): Promise<void> {
    await this.gateway.connect();
  }

  /** Loads pieces, starts the interaction endpoint, then connects gateway shards. */
  public async start({ listen, load }: GatewayClientStartOptions): Promise<void> {
    await this.load(load);
    await this.listen(listen);
    await this.connect();
  }

  /**
   * Disconnects every shard from the gateway. The HTTP server, if listening, is left untouched.
   *
   * @remarks
   * By default, the shards close their sessions, which Discord invalidates. Pass `resumable: true` to keep them
   * resumable instead, e.g. on a graceful shutdown before a deploy. Either way, it waits for the sessions to be
   * written to {@link GatewayClientOptions.sessionStore}.
   *
   * A call made while another one is still disconnecting the shards joins it, keeping the first call's `resumable`.
   *
   * @param options Whether to keep the sessions resumable.
   */
  public destroy(options: GatewayClientDestroyOptions = {}): Promise<void> {
    this.sweepers.destroy();
    this.#destroying ??= this.disconnect(options.resumable ?? false).finally(() => {
      this.#destroying = null;
    });
    return this.#destroying;
  }

  private async disconnect(resumable: boolean): Promise<void> {
    try {
      this.#keepSessions = resumable;
      try {
        // Discord invalidates the session of a connection closed with 1000 or 1001, the default is 1000.
        await this.gateway.destroy(
          this.#keepSessions ? { code: CloseCodes.Resuming, reason: "Resumable shutdown" } : {},
        );
      } finally {
        this.#keepSessions = false;
      }

      await this.#sessions?.flush();
      await this.idle();
    } finally {
      // Even when disconnecting failed: the process is likely to exit next, and what is left should still go out.
      await this.#runDestroyHooks();
    }
  }

  /**
   * Wraps the processing of every dispatch received from now on, see {@link DispatchWrapper}.
   *
   * @remarks
   * Wrappers nest in the order they were added: the first one added is the outermost. The dispatch timeout and the
   * error reporting of the client are outside of every wrapper.
   *
   * @param wrapper The wrapper.
   * @returns A function that removes the wrapper, for the dispatches received after it is called.
   */
  public addDispatchWrapper(wrapper: DispatchWrapper): () => void {
    dispatchWrappers.set(this, [...(dispatchWrappers.get(this) ?? []), wrapper]);
    return () => {
      const wrappers = dispatchWrappers.get(this) ?? [];
      dispatchWrappers.set(
        this,
        wrappers.filter((entry) => entry !== wrapper),
      );
    };
  }

  /**
   * Runs a hook at the end of every {@link GatewayClient.destroy}, see {@link GatewayClientDestroyHook}.
   *
   * @remarks
   * The hooks run one after the other, in the order they were added, even when disconnecting the shards failed. A hook
   * that throws is reported through the `error` event (or logged when nothing listens) and does not stop the others.
   * Adding the same function twice adds it once.
   *
   * @param hook The hook.
   * @returns A function that removes the hook.
   */
  public addDestroyHook(hook: GatewayClientDestroyHook): () => void {
    let hooks = destroyHooks.get(this);
    if (!hooks) destroyHooks.set(this, (hooks = new Set()));
    hooks.add(hook);
    return () => {
      hooks.delete(hook);
    };
  }

  async #runDestroyHooks(): Promise<void> {
    // A copy: a hook added while the hooks run waits for the next destroy.
    for (const hook of Array.from(destroyHooks.get(this) ?? [])) {
      try {
        await hook();
      } catch (error) {
        if (this.listenerCount("error") > 0) this.emit("error", error);
        else this.logger.error("[Gateway] A destroy hook failed:", error);
      }
    }
  }

  /**
   * Runs a cache write of the client's own (e.g. after leaving a guild) in order with the guild's dispatches.
   *
   * @param guildId The ID of the guild.
   * @param task The cache write.
   * @internal
   */
  public async runInGuildOrder<Value>(guildId: string, task: () => Promise<Value>): Promise<Value> {
    let outcome: { value: Value } | { error: unknown } | undefined;
    // Queued tasks must never reject: the outcome is carried out of the queue instead.
    await this.#queue.enqueueGuild(guildId, async () => {
      try {
        outcome = { value: await task() };
      } catch (error) {
        outcome = { error };
      }
    });

    if ("error" in outcome!) throw outcome.error;
    return outcome!.value;
  }

  /**
   * Gets the cache of an entity, building it on first use: the `CacheConstructor` of the discord.js RFC #11426.
   * Every manager of the same entity shares the same cache.
   *
   * @param creator Builds a structure from raw data, for entities the client does not know how to build.
   * @param name The name of the entity.
   */
  public CacheConstructor<Value extends StructureMixin<object>>(
    creator: StructureCreator<Value>,
    name: CacheEntityName,
  ): Cache<Value> {
    let cache = this.#caches.get(name);
    if (cache === undefined) {
      cache = this.#createCache(creator, name);
      this.#caches.set(name, cache);
    }

    return cache as Cache<Value>;
  }

  /**
   * Gets the cache of an entity if it was built already, without building it.
   *
   * @param name The name of the entity.
   * @internal
   */
  public cacheOf(name: CacheEntityName): Cache<any> | undefined {
    return this.#caches.get(name);
  }

  /**
   * Runs a raw store operation, reporting its failure through `cacheError`, see
   * {@link GatewayClientOptions.cacheErrors}. Synchronous when the operation is.
   *
   * @internal
   */
  public guardCache<T>(
    entity: CacheEntityName,
    operation: CacheErrorContext["operation"],
    key: string | null,
    run: () => Awaitable<T>,
    fallback: T,
  ): Awaitable<T> {
    const fail = (error: unknown): T => {
      this.emit("cacheError", error, { entity, key, operation });
      if (this.cacheErrors === "throw") throw error;
      return fallback;
    };

    try {
      const result = run();
      return isPromiseLike(result) ? result.catch(fail) : result;
    } catch (error) {
      return fail(error);
    }
  }

  /**
   * Gets the `filter` of an entity's policy the managers must apply themselves before writing to its cache, see
   * {@link GatewayClientOptions.policies}.
   *
   * @param name The name of the entity.
   * @returns The filter, or `undefined` when there is none or when the entity's store applies it already.
   * @internal
   */
  public cacheFilter(name: CacheEntityName): ((value: object, key: string) => boolean) | undefined {
    const policy = this.#policies?.[name] as CachePolicy<object> | undefined;
    return policy?.filter ? (value, key) => policy.filter!(value, key) : undefined;
  }

  #createCache(creator: StructureCreator<any>, name: CacheEntityName): Cache<any> {
    const managed = (ManagedEntityNames as readonly string[]).includes(name);
    // Managed entities are built by their manager, whoever asked for the cache first: `construct` wraps the data
    // alone, synchronously, while `hydrate` also resolves the relations, from caches that may be asynchronous.
    const construct: StructureCreator<any> = managed
      ? (data) => managerOf(this, name as ManagedEntityName, data)._construct(data)
      : creator;
    const hydrate: (data: object) => Awaitable<StructureMixin<object>> = managed
      ? (data) => managerOf(this, name as ManagedEntityName, data)._build(data)
      : creator;
    const keyOf = managed
      ? (data: object) => managerOf(this, name as ManagedEntityName, data).keyOf(data)
      : (data: object) => (data as { id: string }).id;

    if (this.#cacheConstructor) {
      // Re-resolves the relations of a long-lived instance, which would otherwise keep the ones of the day it was
      // built: a member's voice state would not follow `VOICE_STATE_UPDATE`.
      const refresh = (value: StructureMixin<object>) => {
        const refreshed = refreshRelations(value, hydrate);
        if (isPromiseLike(refreshed)) {
          // Nothing awaits the promise, so its rejection must not go unhandled.
          refreshed.catch(() => undefined);
          throw new GatewayTypeError("CacheConstructorAsynchronous", name);
        }

        return refreshed;
      };
      return new this.#cacheConstructor(construct, name, {
        keyOf,
        refresh,
        ...this.#cacheOptions[name],
      });
    }

    const store = this.#stores?.[name] as EntityCache<any> | undefined;
    // Relations may be read from any store, so no cache is synchronous unless every store is.
    const synchronous = () => this.#storesSynchronous;
    if (store === undefined) return new NullCache(construct, name, { hydrate, synchronous });
    return new EntityStoreCache(construct, name, {
      store,
      keyOf,
      hydrate,
      synchronous,
      guard: (operation, key, run, fallback) =>
        this.guardCache(name, operation, key, run, fallback),
    });
  }

  // The raw view of the structure caches, which dispatches are written into.
  #createStructureStores(policies: CachePolicies | undefined): EntityCaches {
    return createCache({
      policies,
      makeCache: (name) =>
        (ManagedEntityNames as readonly string[]).includes(name)
          ? createStructureStoreAdapter(this.CacheConstructor(() => undefined as never, name))
          : new MemoryEntityCache(this.#cacheOptions[name]?.maxSize ?? Infinity),
    });
  }

  /**
   * Resolves once every dispatch received so far has been processed.
   */
  public async idle(): Promise<void> {
    await this.#queue.idle();
  }

  /**
   * Fetches Discord's default soundboard sounds, which every guild can play.
   */
  public async fetchDefaultSoundboardSounds(): Promise<SoundboardSound[]> {
    const sounds = await this.api.soundboardSounds.getSoundboardDefaultSounds();
    return sounds.map((sound) => new SoundboardSound(sound));
  }

  /**
   * Fetches a webhook. discord.js: `client.fetchWebhook(id, token)`.
   *
   * @param webhookId The ID of the webhook.
   * @param token The webhook's token, to fetch it without the bot's authorization.
   */
  public fetchWebhook(webhookId: string, token?: string): Promise<Webhook> {
    return this.webhooks.fetch(webhookId, token);
  }

  /**
   * Deletes a webhook, like discord.js's `Client#deleteWebhook`.
   *
   * @param webhookId The ID of the webhook.
   * @param options The webhook's token, to delete it without the bot's authorization, and the reason for the audit log.
   */
  public deleteWebhook(
    webhookId: string,
    options: { token?: string; reason?: string } = {},
  ): Promise<void> {
    return this.webhooks.delete(webhookId, options);
  }

  /**
   * Fetches the public preview of a guild, like discord.js's `Client#fetchGuildPreview`.
   *
   * @param guild The guild, or its ID.
   */
  public fetchGuildPreview(guild: IdResolvable): Promise<GuildPreview> {
    return this.guilds.fetchPreview(resolveId(guild));
  }

  /**
   * Builds the URL that adds the bot to a guild, like discord.js's `Client#generateInvite`.
   *
   * @param options The scopes, permissions and guild of the invite.
   * @throws A `GatewayTypeError`: `InvalidMissingScopes` without `bot` or `applications.commands`,
   * `InvalidScopesWithPermissions` for permissions without `bot`, `InvalidElement` for an unknown scope.
   */
  public generateInvite(options: InviteGenerationOptions): string {
    const { scopes } = options;
    if (
      !scopes.some(
        (scope) => scope === OAuth2Scopes.Bot || scope === OAuth2Scopes.ApplicationsCommands,
      )
    ) {
      throw new GatewayTypeError("InvalidMissingScopes");
    }

    if (!scopes.includes(OAuth2Scopes.Bot) && options.permissions) {
      throw new GatewayTypeError("InvalidScopesWithPermissions");
    }

    const validScopes: readonly string[] = Object.values(OAuth2Scopes);
    const invalid = scopes.find((scope) => !validScopes.includes(scope));
    if (invalid) throw new GatewayTypeError("InvalidElement", "Array", "scopes", invalid);

    const query = makeURLSearchParams({
      client_id: this.application.id,
      scope: scopes.join(" "),
      disable_guild_select: options.disableGuildSelect,
    });
    if (options.permissions) {
      const permissions = PermissionsBitField.resolve(options.permissions);
      if (permissions) query.set("permissions", permissions.toString());
    }

    if (options.guild) query.set("guild_id", resolveId(options.guild));
    return `${DefaultRestOptions.api}${Routes.oauth2Authorization()}?${query}`;
  }

  /**
   * Fetches a guild template by its code. discord.js: `client.fetchGuildTemplate(code)`.
   *
   * @param code The code of the template, or its URL.
   */
  public fetchGuildTemplate(code: string): Promise<GuildTemplate> {
    return this.templates.fetch(code);
  }

  /**
   * Fetches the public widget of a guild, which must be enabled. Needs no membership of the guild.
   *
   * @param guildId The ID of the guild.
   */
  public async fetchGuildWidget(guildId: string): Promise<Widget> {
    return new Widget(await this.api.guilds.getWidget(guildId));
  }

  /**
   * Fetches an invite by its code.
   *
   * @param code The code of the invite, or its URL.
   * @param options Whether to include the approximate counts (default), and a scheduled event to attach.
   */
  public async fetchInvite(
    code: string,
    options: { withCounts?: boolean; guildScheduledEventId?: string } = {},
  ): Promise<BaseInvite> {
    const invite = await this.api.invites.get(resolveInviteCode(code), {
      with_counts: options.withCounts ?? true,
      guild_scheduled_event_id: options.guildScheduledEventId,
    });
    const [guild, channel, inviter, targetUser] = await Promise.all([
      invite.guild ? this.guilds.cache.get(invite.guild.id) : undefined,
      invite.channel ? this.channels.cache.get(invite.channel.id) : undefined,
      invite.inviter ? this.users._resolveData(invite.inviter) : undefined,
      invite.target_user ? this.users._resolveData(invite.target_user) : undefined,
    ]);
    return bindClient(
      createInvite(invite, { guild: guild ?? null, channel: channel ?? null, inviter, targetUser }),
      this,
    );
  }

  /**
   * Fetches a sticker, standard or from a guild.
   *
   * @param stickerId The ID of the sticker.
   */
  public async fetchSticker(stickerId: string): Promise<Sticker> {
    return new Sticker(await this.api.stickers.get(stickerId));
  }

  /**
   * Fetches the packs of standard stickers.
   */
  public async fetchStickerPacks(): Promise<StickerPack[]> {
    const { sticker_packs: packs } = await this.api.stickers.getStickers();
    return packs.map((pack) => new StickerPack(pack));
  }

  /**
   * Fetches the voice regions available to the bot.
   */
  public async fetchVoiceRegions(): Promise<APIVoiceRegion[]> {
    return this.api.voice.getVoiceRegions();
  }

  /**
   * The dispatches received but not processed yet, and the partitions (guilds, direct message channels) they are
   * queued in. A growing `pending` count usually means a slow or unreachable cache.
   */
  public get queueStats(): DispatchQueueStats {
    return this.#queue.stats;
  }

  /**
   * How long the client has been ready, in milliseconds, like discord.js's `Client#uptime`. `null` until
   * `clientReady` is first emitted.
   */
  public get uptime(): number | null {
    return this.clientReadyTimestamp === null ? null : Date.now() - this.clientReadyTimestamp;
  }

  /**
   * The time the client last became ready, like discord.js's `Client#readyAt`. `null` until `clientReady` is first
   * emitted.
   */
  public get clientReadyAt(): Date | null {
    return this.clientReadyTimestamp === null ? null : new Date(this.clientReadyTimestamp);
  }

  /**
   * Whether the client already emitted `clientReady`, like discord.js's `Client#isReady()`.
   */
  public isClientReady(): boolean {
    return this.clientReadyTimestamp !== null;
  }

  /**
   * Serializes the previous state a dispatch's handler read (the `state` of the `dispatch` event) to plain data other
   * processes can {@link GatewayClient.reviveDispatchState revive}.
   *
   * @param type The dispatch type, e.g. `MESSAGE_UPDATE`.
   * @param state The state, as passed to the `dispatch` event.
   * @returns The plain data, `undefined` when there is no state or the type keeps none.
   */
  public serializeDispatchState(type: string, state: unknown): unknown {
    if (state === undefined) return undefined;
    return DispatchStateCodecs[type as GatewayDispatchEvents]?.serialize(state);
  }

  /**
   * Builds the structures of a state {@link GatewayClient.serializeDispatchState serialized} on another process, to
   * hand to {@link GatewayClient.replayDispatch}. Relations resolve from this client's cache as it is now, so they can
   * be newer than the dispatch.
   *
   * @param type The dispatch type.
   * @param state The serialized state, `undefined` when there was none.
   * @param data The dispatch data.
   */
  public async reviveDispatchState(type: string, state: unknown, data: unknown): Promise<unknown> {
    if (state === undefined) return undefined;
    return DispatchStateCodecs[type as GatewayDispatchEvents]?.revive(this, state, data);
  }

  /**
   * Like `emit`, but resolves once the listeners' promises settled and rejects with the first failure.
   *
   * @internal
   */
  public emitAndWait(event: string, args: readonly unknown[]): Promise<void> {
    return emitAndWait(this, event, args);
  }

  /**
   * Whether the dispatches of this client are forwarded to workers, which replay them on their own listeners, see
   * `forwardGatewayDispatches` from `@wolfstar/plugin-broker`. Listeners registered with
   * {@link RegisterAsDispatchListener} stay idle on a client that does.
   */
  public get forwardsDispatches(): boolean {
    return this.#dispatchForwarders > 0;
  }

  /**
   * Marks this client as forwarding its dispatches, until the returned function is called. Called by
   * `forwardGatewayDispatches`, it counts, so the client keeps forwarding while any forwarder is left.
   *
   * @returns A function to undo the mark, which does nothing when called again.
   */
  public markDispatchesForwarded(): () => void {
    this.#dispatchForwarders++;
    let marked = true;
    return () => {
      if (!marked) return;
      marked = false;
      this.#dispatchForwarders--;
    };
  }

  /**
   * The dispatch types {@link GatewayClient.replayDispatch} turns into events.
   */
  public get replayDispatchTypes(): readonly string[] {
    return this.actions.types().filter((type) => type !== GatewayDispatchEvents.Ready);
  }

  /**
   * Handles a dispatch another process received and wrote to the shared cache: emits `raw`, then the matching
   * {@link GatewayEventMap} event, exactly as {@link GatewayClient.handleDispatch} would for a dispatch of this
   * client, but without reading or writing the cache and without emitting `dispatch`, so a worker that never
   * connects to Discord sees the events of the gateway process's client.
   *
   * @remarks
   * Dispatches of a guild are handled in the order they were replayed, like the ones of a connected client.
   * `READY` and `INTERACTION_CREATE` are ignored.
   *
   * @param payload The dispatch type and data, and its sequence number on the shard that received it, `0` when
   * unknown. `raw` listeners get it as a full gateway payload, with its `op`.
   * @param shardId The ID of the shard that received it, on the process that did.
   * @param state The previous state, revived with {@link GatewayClient.reviveDispatchState}.
   * @returns A promise rejecting when a listener or the handler throws, so the caller can retry the dispatch.
   */
  public async replayDispatch(
    payload: { t: string; d: unknown; s?: number },
    shardId: number,
    state?: unknown,
  ): Promise<void> {
    const dispatch = {
      op: GatewayOpcodes.Dispatch,
      s: payload.s ?? 0,
      t: payload.t,
      d: payload.d,
    } as GatewayDispatchPayload;
    const outcome: { failed: boolean; error?: unknown } = { failed: false };

    // The queue never sees a rejection (its chain would break): the failure is carried out and rethrown below.
    await this.#queue.enqueue(shardId, dispatchPartition(dispatch), async () => {
      try {
        await this.emitAndWait("raw", [dispatch, shardId]);
        if (
          dispatch.t === GatewayDispatchEvents.InteractionCreate ||
          dispatch.t === GatewayDispatchEvents.Ready
        ) {
          return;
        }

        await this.actions.get(dispatch.t)?.handle(dispatch.d, state, shardId, true);
      } catch (error) {
        outcome.failed = true;
        outcome.error = error;
      }
    });

    if (outcome.failed) throw outcome.error;
  }

  /**
   * Processes a gateway dispatch: emits it as `raw`, writes it into the cache, emits it as `dispatch`, and emits the
   * matching {@link GatewayEventMap} event, if any.
   *
   * @param payload The dispatch payload.
   * @param shardId The ID of the shard that received it.
   */
  protected async handleDispatch(payload: GatewayDispatchPayload, shardId: number): Promise<void> {
    this.emit("raw", payload, shardId);

    // Interactions are served by the HTTP endpoint, see the `DispatchHandlers` remarks.
    if (payload.t === GatewayDispatchEvents.InteractionCreate) return;
    // A rate limited members request gets no chunks: fail it now rather than at its timeout.
    if (payload.t === GatewayDispatchEvents.RateLimited) this.members.handleRateLimited(payload.d);

    const action = this.actions.get(payload.t);
    // `READY` is never dropped: it sets `client.user` and `shardReady` from the payload alone, and a shard without it
    // looks dead to the bot. Reconciling the cache with it is best effort, see `reconcileGuilds`.
    const isReady = payload.t === GatewayDispatchEvents.Ready;
    if (isReady) {
      await this.reconcileGuilds(payload.d, shardId);
      // The guilds this shard's `READY` listed as initially unavailable, awaited by `clientReady`. Once it fired,
      // nothing waits for them any more.
      if (this.clientReadyTimestamp === null) {
        const expected = new Set(payload.d.guilds.map((guild) => guild.id));
        if (expected.size > 0) this.#expectedGuilds.set(shardId, expected);
        else this.#expectedGuilds.delete(shardId);
      }
    }

    let state: unknown;
    try {
      state = await action?.before(payload.d);
      if (this.cache) {
        await applyGatewayDispatch(this.cache, payload, { clientUserId: this.user?.id ?? this.id });
      }
    } catch (error) {
      if (this.cacheFailure === "skip" && !isReady) throw error;
      this.reportError(error, payload.t, shardId);
      state = undefined;
    }

    this.emit("dispatch", payload, shardId, state);
    await action?.handle(payload.d, state, shardId);

    if (this.clientReadyTimestamp === null) {
      if (isReady) {
        await this.#checkClientReady();
      } else if (
        (payload.t === GatewayDispatchEvents.GuildCreate ||
          payload.t === GatewayDispatchEvents.GuildDelete) &&
        this.#forgetExpectedGuild(shardId, payload.d.id)
      ) {
        await this.#checkClientReady();
      }
    }
  }

  // Stops waiting for a guild of a shard, returning whether it was waited for.
  #forgetExpectedGuild(shardId: number, guildId: string): boolean {
    const expected = this.#expectedGuilds.get(shardId);
    if (!expected?.delete(guildId)) return false;
    if (expected.size === 0) this.#expectedGuilds.delete(shardId);
    return true;
  }

  // A shard resuming a stored session gets no `READY`, which is what sets `client.user` and runs the ready check. It has
  // no guilds to wait for either: the cache already holds them.
  async #readyAfterResume(shardId: number): Promise<void> {
    // Best effort, like `reconcileGuilds`: a cache or REST outage must not keep the client from becoming ready, which
    // would be the same bug under another trigger. `client.user` stays `null` and the failure is reported.
    await this.#restoreUser().catch((error) => this.reportError(error, "RESUMED", shardId));
    await this.#checkClientReady().catch((error) => this.reportError(error, "RESUMED", shardId));
  }

  #restoreUser(): Promise<void> {
    if (this.user) return Promise.resolve();
    this.#userRestore ??= this.#loadUser().finally(() => {
      this.#userRestore = null;
    });
    return this.#userRestore;
  }

  async #loadUser(): Promise<void> {
    let data: APIUser | undefined;
    try {
      data = await this.cache?.users?.get(this.id);
    } catch {
      // The API below is the fallback for a cache that cannot answer.
    }
    data ??= await this.api.users.getCurrent();
    this.user ??= bindClient(new ClientUser(data), this);
  }

  /**
   * Emits `clientReady` once every shard this client manages has connected and every guild `READY` listed as
   * initially unavailable became available, or {@link GatewayClientOptions.waitGuildTimeout} elapses, like
   * discord.js's `Client#_checkReady`.
   *
   * @remarks
   * `waitGuildTimeout` bounds the wait on guild availability only: once it elapses, the still-unavailable guilds are
   * forgotten (so a later `GUILD_CREATE`/`GUILD_DELETE` for one of them does not spuriously re-run this), but every
   * shard connecting is never skipped, however long that takes — there is no such timeout for it, matching
   * `@discordjs/ws`, which waits for the network rather than giving up.
   *
   * A shard that resumes a stored session reaches it through `RESUMED` instead of `READY`, see {@link GatewayClient.user}.
   *
   * Unlike discord.js, `clientReady` only ever fires once: subsequent guild or shard activity does not re-trigger it.
   */
  async #checkClientReady(): Promise<void> {
    // A concurrent shard's call already triggered it.
    if (this.clientReadyTimestamp !== null) return;

    if (this.#clientReadyTimer) {
      clearTimeout(this.#clientReadyTimer);
      this.#clientReadyTimer = null;
    }

    if (this.#expectedGuilds.size > 0) {
      // Without the `Guilds` intent, Discord never sends the unavailable guilds' data, so no `GUILD_CREATE` for them
      // ever arrives: there is nothing to wait for.
      const hasGuildsIntent = (this.#intents & GatewayIntentBits.Guilds) !== 0;
      this.#clientReadyTimer = setTimeout(
        () => {
          this.#clientReadyTimer = null;
          this.#expectedGuilds.clear();
          void this.#checkClientReady();
        },
        hasGuildsIntent ? this.waitGuildTimeout : 0,
      );
      this.#clientReadyTimer.unref?.();
      return;
    }

    const statuses = await this.gateway.fetchStatus();
    // Re-check: a concurrent call may have triggered it, or a shard may have disconnected, while this one awaited
    // the shards' statuses.
    if (this.clientReadyTimestamp !== null || this.#expectedGuilds.size > 0) return;

    const everyShardReady = [...statuses.values()].every(
      (status) => status === WebSocketShardStatus.Ready,
    );
    if (everyShardReady) this.#triggerClientReady();
    // Otherwise, nothing left to bound with a timer: the next shard to connect re-enters here through its own
    // `READY`.
  }

  // Sets `clientReadyTimestamp` and emits `clientReady`, guarding against a concurrent call (a racing shard, or the
  // fallback timer) doing it first: this is always called synchronously, with no `await` before it, so the guard
  // cannot itself be raced.
  #triggerClientReady(): void {
    if (this.clientReadyTimestamp !== null) return;
    this.clientReadyTimestamp = Date.now();
    this.emit("clientReady", this);
  }

  /**
   * Drops the cached guilds of a shard its `READY` no longer lists, and emits `dispatch` and `guildDelete` for each of
   * them.
   *
   * @remarks
   * They are the guilds the bot left while it was disconnected, or while the process was down with a persistent
   * cache. Discord does not replay those removals on a new session, so the cache would otherwise keep them forever.
   *
   * Each drop is handled as a `GUILD_DELETE` (with `s: 0`) Discord would have sent, `raw` aside: `dispatch` fires once
   * the guild is gone from the cache, with the cached guild as its state, so forwarding `dispatch` to other processes
   * (`@wolfstar/plugin-broker`'s `forwardGatewayDispatches`) carries these deletions too.
   *
   * It needs a guilds cache able to enumerate its entries, and is skipped without one.
   *
   * It is best effort: any failure (cache unreachable, unknown shard count) is reported through `error` and stops the
   * reconciliation, keeping the remaining guilds, but never fails `READY` itself.
   *
   * @param data The `READY` data.
   * @param shardId The shard that received it.
   */
  protected async reconcileGuilds(data: GatewayReadyDispatchData, shardId: number): Promise<void> {
    try {
      await this.dropUnlistedGuilds(data, shardId);
    } catch (error) {
      this.reportError(error, GatewayDispatchEvents.Ready, shardId);
    }
  }

  private async dropUnlistedGuilds(data: GatewayReadyDispatchData, shardId: number): Promise<void> {
    // Telling the guilds the bot left apart takes the list of the cached ones.
    const { cache } = this;
    const guilds = cache?.guilds;
    if (!cache || !guilds || !isIterableCache(guilds)) return;

    const cached = await guilds.keys();
    if (cached.length === 0) return;

    // Without the shard count, the guilds of this shard cannot be told apart from the others'.
    const count = data.shard?.[1] ?? this.#shardCount ?? (await this.gateway.getShardCount());
    const listed = new Set(data.guilds.map((guild) => guild.id));
    const shardCount = BigInt(count);
    const action = this.actions.get(GatewayDispatchEvents.GuildDelete);
    for (const id of cached) {
      if (listed.has(id) || Number((BigInt(id) >> 22n) % shardCount) !== shardId) continue;

      // Taken through the steps `handleDispatch` takes for a `GUILD_DELETE` Discord sends, `raw` aside (Discord did
      // not send this one): `dispatch` is what forwards it to the processes sharing the cache, such as a broker's
      // workers, which would otherwise never see this guild go.
      const payload: GatewayDispatchPayload = {
        op: GatewayOpcodes.Dispatch,
        s: 0,
        t: GatewayDispatchEvents.GuildDelete,
        d: { id },
      };
      const state = await action?.before(payload.d);
      await applyGatewayDispatch(cache, payload);
      this.emit("dispatch", payload, shardId, state);
      await action?.handle(payload.d, state, shardId);
    }
  }

  private async runDispatch(
    payload: GatewayDispatchPayload,
    shardId: number,
    partition: string | null,
  ): Promise<void> {
    const timeout = this.dispatchTimeout;
    const timer =
      timeout === null
        ? null
        : setTimeout(() => {
            this.reportError(
              new DispatchTimeoutError(payload.t, shardId, partition, timeout),
              payload.t,
              shardId,
            );
          }, timeout);
    timer?.unref?.();

    try {
      await this.#wrapDispatch({ payload, shardId, partition });
    } catch (error) {
      this.reportError(error, payload.t, shardId);
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  #wrapDispatch(dispatch: WrappedDispatch): Promise<void> {
    let run = () => this.handleDispatch(dispatch.payload, dispatch.shardId);
    // Read once, so a wrapper added or removed meanwhile only changes the next dispatches.
    const wrappers = dispatchWrappers.get(this) ?? [];
    for (let index = wrappers.length - 1; index >= 0; index--) {
      const wrapper = wrappers[index]!;
      const inner = run;
      run = () => wrapper(dispatch, inner);
    }

    return run();
  }

  private sessionCallbacks(
    options: GatewayClientOptions,
  ): Pick<OptionalWebSocketManagerOptions, "retrieveSessionInfo" | "updateSessionInfo"> {
    const { sessionStore, gateway } = options;
    if (sessionStore && (gateway?.retrieveSessionInfo || gateway?.updateSessionInfo)) {
      throw new GatewayTypeError("ClientSessionStoreConflict");
    }

    let retrieve =
      gateway?.retrieveSessionInfo ?? DefaultWebSocketManagerOptions.retrieveSessionInfo;
    let update = gateway?.updateSessionInfo ?? DefaultWebSocketManagerOptions.updateSessionInfo;
    if (sessionStore) {
      const timeout =
        options.sessionStoreTimeout === undefined ? 5_000 : options.sessionStoreTimeout;
      const sessions = new GatewaySessionMirror(sessionStore, timeout, (error) =>
        this.reportError(error, `the session store ${error.operation}`, error.shardId),
      );
      this.#sessions = sessions;
      // Both directions keep `GatewaySessionInfo` assignable to and from `@discordjs/ws`'s `SessionInfo`.
      retrieve = (shardId): Promise<SessionInfo | null> => sessions.get(shardId);
      update = (shardId, info) => sessions.set(shardId, info);
    }

    return {
      retrieveSessionInfo: retrieve,
      // `@discordjs/ws` drops the session of every shard destroyed without resuming, a resumable shutdown included:
      // the session must stay stored for the next process to resume it.
      updateSessionInfo: (shardId, info) =>
        info === null && this.#keepSessions ? undefined : update(shardId, info),
    };
  }

  // Emitting "error" without listeners throws, which would reject the queue and stall the partition.
  private reportError(error: unknown, type: string, shardId: number): void {
    if (this.listenerCount("error") > 0) this.emit("error", error);
    else this.logger.error(`[Gateway] [Shard ${shardId}] Failed to process ${type}:`, error);
  }
}

/**
 * Builds the raw stores of a client out of its options: the stores of `makeCache` (or `cache`), wrapped by
 * `policies`. `undefined` when no entity kind is stored, which `cache: null` asks for.
 */
function resolveCache(options: GatewayClientOptions): EntityCaches | undefined {
  const { makeCache, cache, policies } = options;
  const source: CacheFactory | undefined =
    makeCache ?? (cache ? (entity) => cache[entity] : undefined);
  if (!source) return undefined;

  const resolved =
    source === makeCache || policies ? createCache({ makeCache: source, policies }) : cache!;
  return Object.keys(resolved).length === 0 ? undefined : resolved;
}
