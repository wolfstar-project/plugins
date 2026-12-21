import { DiscordAPIError } from "@discordjs/rest";
import { WebSocketShardEvents } from "@discordjs/ws";
import { container } from "@wolfstar/http-framework";
import { createInMemoryCache, soundboardSoundKey } from "@wolfstar/plugin-cache";
import {
  ChannelType,
  GatewayDispatchEvents,
  GatewayOpcodes,
  GuildScheduledEventEntityType,
  GuildScheduledEventPrivacyLevel,
  GuildScheduledEventStatus,
  Routes,
  StageInstancePrivacyLevel,
  type APIGuildScheduledEvent,
  type APISoundboardSound,
  type GatewayDispatchPayload,
} from "discord-api-types/v10";
import { afterEach, describe, expect, test, vi } from "vitest";
import {
  GatewayClient,
  GuildScheduledEvent,
  type Guild,
  SoundboardSound,
  type GatewayClientOptions,
  type GatewayEventMap,
  type GatewayEventName,
  type StageChannel,
  type VoiceChannel,
} from "../src/index.js";
import { cacheModes, type CacheMode } from "./fixtures/cacheModes.js";

const guildId = "100000000000000010";
const channelId = "200000000000000020";
const eventId = "300000000000000030";
const userId = "600000000000000600";
const user = { id: userId, username: "wolf", discriminator: "0", global_name: null, avatar: null };

// Pass `{}` for the default cache of structure instances.
function createClient(options: Partial<GatewayClientOptions> = { cache: createInMemoryCache() }) {
  return new GatewayClient({
    discordPublicKey: "0".repeat(64),
    discordToken: "test-token",
    clientId: "266624760782258186",
    intents: 0,
    ...options,
  });
}

async function dispatch(client: GatewayClient, t: GatewayDispatchEvents, d: unknown) {
  const payload = { op: GatewayOpcodes.Dispatch, s: 1, t, d } as GatewayDispatchPayload;
  client.gateway.emit(WebSocketShardEvents.Dispatch, payload, 0);
  await client.idle();
}

function record<Event extends GatewayEventName>(client: GatewayClient, event: Event) {
  const calls: GatewayEventMap[Event][] = [];
  client.on(event, (...args: any[]) => {
    calls.push(args as GatewayEventMap[Event]);
  });
  return calls;
}

function scheduledEvent(extra: Partial<APIGuildScheduledEvent> = {}): APIGuildScheduledEvent {
  return {
    id: eventId,
    guild_id: guildId,
    channel_id: null,
    creator_id: userId,
    creator: user,
    name: "Full moon",
    description: null,
    scheduled_start_time: "2026-10-01T20:00:00.000Z",
    scheduled_end_time: "2026-10-01T22:00:00.000Z",
    privacy_level: GuildScheduledEventPrivacyLevel.GuildOnly,
    status: GuildScheduledEventStatus.Scheduled,
    entity_type: GuildScheduledEventEntityType.External,
    entity_id: null,
    entity_metadata: { location: "The den" },
    recurrence_rule: null,
    ...extra,
  } as APIGuildScheduledEvent;
}

function sound(extra: Partial<APISoundboardSound> = {}): APISoundboardSound {
  return {
    sound_id: "400000000000000040",
    name: "howl",
    volume: 1,
    emoji_id: null,
    emoji_name: "🐺",
    guild_id: guildId,
    available: true,
    ...extra,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("scheduled events", () => {
  test("GIVEN create THEN the options are converted and the creator cached", async () => {
    const client = createClient();
    const post = vi.spyOn(container.rest, "post").mockResolvedValue(scheduledEvent());

    const event = await client.guilds.scheduledEvents(guildId).create({
      name: "Full moon",
      scheduledStartTime: Date.parse("2026-10-01T20:00:00.000Z"),
      scheduledEndTime: new Date("2026-10-01T22:00:00.000Z"),
      privacyLevel: GuildScheduledEventPrivacyLevel.GuildOnly,
      entityType: GuildScheduledEventEntityType.External,
      entityMetadata: { location: "The den" },
    });

    expect(post.mock.calls[0]![1]).toMatchObject({
      body: {
        name: "Full moon",
        scheduled_start_time: "2026-10-01T20:00:00.000Z",
        scheduled_end_time: "2026-10-01T22:00:00.000Z",
        entity_metadata: { location: "The den" },
      },
    });
    expect(event).toBeInstanceOf(GuildScheduledEvent);
    expect(event.location).toBe("The den");
    expect(event.url).toBe(`https://discord.com/events/${guildId}/${eventId}`);
    expect(await client.cache!.users.get(userId)).toBeDefined();
  });

  test("GIVEN setStatus THEN the event is patched", async () => {
    const client = createClient();
    vi.spyOn(container.rest, "patch").mockResolvedValue(
      scheduledEvent({ status: GuildScheduledEventStatus.Active }),
    );
    const event = await client.guilds.scheduledEvents(guildId)._build(scheduledEvent());

    await event.setStatus(GuildScheduledEventStatus.Active);

    expect(event.isActive()).toBe(true);
  });

  test("GIVEN fetchSubscribers THEN users and members are cached", async () => {
    const client = createClient();
    vi.spyOn(container.rest, "get").mockResolvedValue([
      {
        guild_scheduled_event_id: eventId,
        user,
        member: { roles: [], joined_at: "2026-01-01T00:00:00.000Z" },
      },
    ]);
    const event = await client.guilds.scheduledEvents(guildId)._build(scheduledEvent());

    const [subscriber] = await event.fetchSubscribers({ withMember: true });

    expect(subscriber!.user.id).toBe(userId);
    expect(subscriber!.member?.guildId).toBe(guildId);
  });

  test("GIVEN event dispatches THEN create, update, and user add are emitted", async () => {
    const client = createClient();
    const updated = record(client, "guildScheduledEventUpdate");
    const subscribed = record(client, "guildScheduledEventUserAdd");

    await dispatch(client, GatewayDispatchEvents.GuildScheduledEventCreate, scheduledEvent());
    await dispatch(
      client,
      GatewayDispatchEvents.GuildScheduledEventUpdate,
      scheduledEvent({ name: "Blood moon" }),
    );
    await dispatch(client, GatewayDispatchEvents.GuildScheduledEventUserAdd, {
      guild_scheduled_event_id: eventId,
      user_id: userId,
      guild_id: guildId,
    });

    const [[previous, current]] = updated;
    expect(previous?.name).toBe("Full moon");
    expect(current.name).toBe("Blood moon");
    expect(subscribed[0]![0]?.id).toBe(eventId);
    expect(subscribed[0]![1]?.id).toBe(userId);
  });
});

describe("stage instances", () => {
  const stage = {
    id: "500000000000000050",
    guild_id: guildId,
    channel_id: channelId,
    topic: "Howling lessons",
    privacy_level: StageInstancePrivacyLevel.GuildOnly,
    discoverable_disabled: false,
    guild_scheduled_event_id: null,
  };

  async function stageChannel(client: GatewayClient) {
    await client.cache!.channels.set(channelId, {
      id: channelId,
      type: ChannelType.GuildStageVoice,
      name: "stage",
      guild_id: guildId,
    } as never);
    return (await client.channels.cache.get(channelId)) as StageChannel;
  }

  test("GIVEN createStageInstance and setTopic THEN the stage is started and edited", async () => {
    const client = createClient();
    const channel = await stageChannel(client);
    const post = vi.spyOn(container.rest, "post").mockResolvedValue(stage);
    vi.spyOn(container.rest, "patch").mockResolvedValue({ ...stage, topic: "Pack meeting" });

    const instance = await channel.createStageInstance({
      topic: "Howling lessons",
      sendStartNotification: true,
    });
    await instance.setTopic("Pack meeting");

    expect(post).toHaveBeenCalledWith(Routes.stageInstances(), {
      body: {
        channel_id: channelId,
        topic: "Howling lessons",
        privacy_level: undefined,
        send_start_notification: true,
        guild_scheduled_event_id: undefined,
      },
      reason: undefined,
    });
    expect(instance.topic).toBe("Pack meeting");
    expect(((await channel.fetchStageInstance()) ?? null)?.topic).toBe("Pack meeting");
  });

  test("GIVEN a stage that is not live THEN fetchStageInstance is null", async () => {
    const client = createClient();
    const channel = await stageChannel(client);
    vi.spyOn(container.rest, "get").mockRejectedValue(
      new DiscordAPIError(
        { code: 10_067, message: "Unknown Stage Instance" },
        10_067,
        404,
        "GET",
        "/stage-instances/x",
        {},
      ),
    );

    expect(await channel.fetchStageInstance()).toBeNull();
  });
});

describe("soundboard", () => {
  test("GIVEN fetchAll THEN the guild's sounds are cached with their URL", async () => {
    const client = createClient();
    vi.spyOn(container.rest, "get").mockResolvedValue({ items: [sound({ user })] });

    const [first] = await client.guilds.soundboardSounds(guildId).fetchAll();

    expect(first).toBeInstanceOf(SoundboardSound);
    expect(first!.user?.id).toBe(userId);
    expect(first!.url).toBe("https://cdn.discordapp.com/soundboard-sounds/400000000000000040");
    expect(
      await client.cache!.soundboardSounds.get(soundboardSoundKey(guildId, first!.soundId)),
    ).toBeDefined();
  });

  test("GIVEN a default sound THEN it cannot be edited, and it can be played", async () => {
    const client = createClient();
    await client.cache!.channels.set(channelId, {
      id: channelId,
      type: ChannelType.GuildVoice,
      name: "voice",
      guild_id: guildId,
    } as never);
    const post = vi.spyOn(container.rest, "post").mockResolvedValue(undefined);
    vi.spyOn(container.rest, "get").mockResolvedValue([
      sound({ sound_id: "1", guild_id: undefined }),
    ]);
    const channel = (await client.channels.cache.get(channelId)) as VoiceChannel;

    const [howl] = await client.fetchDefaultSoundboardSounds();
    await channel.sendSoundboardSound(howl!);

    await expect(howl!.edit({ name: "x" })).rejects.toThrow(/Default soundboard sounds/);
    expect(post).toHaveBeenCalledWith(Routes.sendSoundboardSound(channelId), {
      body: { sound_id: "1", source_guild_id: undefined },
    });
  });

  test("GIVEN GUILD_SOUNDBOARD_SOUND_DELETE THEN the cached sound is emitted", async () => {
    const client = createClient();
    const calls = record(client, "guildSoundboardSoundDelete");

    await dispatch(client, GatewayDispatchEvents.GuildSoundboardSoundCreate, sound());
    await dispatch(client, GatewayDispatchEvents.GuildSoundboardSoundDelete, {
      sound_id: sound().sound_id,
      guild_id: guildId,
    });

    expect(calls[0]![0]?.name).toBe("howl");
  });
});

describe("guild deletion", () => {
  test("GIVEN GUILD_DELETE under the default cache THEN the guild's entities leave the manager caches", async () => {
    const client = createClient({});
    await dispatch(client, GatewayDispatchEvents.GuildCreate, {
      id: guildId,
      name: "Pack",
      channels: [{ id: channelId, type: ChannelType.GuildText, name: "general" }],
      members: [
        { user, roles: [], joined_at: "2026-01-01T00:00:00.000Z", deaf: false, mute: false },
      ],
      roles: [{ id: guildId, name: "@everyone", permissions: "0", position: 0 }],
      emojis: [],
      stickers: [],
    });
    expect(await client.guilds.cache.has(guildId)).toBe(true);
    expect(await client.channels.cache.getSize()).toBe(1);
    expect(await client.roles.cache.getSize()).toBe(1);
    expect(await client.members.cache.getSize()).toBe(1);

    await dispatch(client, GatewayDispatchEvents.GuildDelete, { id: guildId });

    expect(await client.guilds.cache.has(guildId)).toBe(false);
    expect(await client.channels.cache.getSize()).toBe(0);
    expect(await client.roles.cache.getSize()).toBe(0);
    expect(await client.members.cache.getSize()).toBe(0);
  });
});

describe.each(Object.keys(cacheModes) as CacheMode[])(
  "guild availability with %s cache",
  (mode) => {
    const newGuild = {
      id: guildId,
      name: "Pack",
      channels: [],
      members: [],
      roles: [],
      emojis: [],
      stickers: [],
    };

    function recordGuildEvents(client: GatewayClient) {
      const calls: [string, ...unknown[]][] = [];
      for (const event of [
        "guildCreate",
        "guildAvailable",
        "guildDelete",
        "guildUnavailable",
      ] as const) {
        client.on(event, (...args: unknown[]) => void calls.push([event, ...args]));
      }
      return calls;
    }

    test("GIVEN a guild READY lists as unavailable THEN its GUILD_CREATE also emits guildAvailable", async () => {
      const client = createClient(cacheModes[mode]());
      const calls = recordGuildEvents(client);

      await dispatch(client, GatewayDispatchEvents.Ready, {
        user,
        guilds: [{ id: guildId, unavailable: true }],
        session_id: "s",
      });
      await dispatch(client, GatewayDispatchEvents.GuildCreate, newGuild);

      // Without a cache, nothing remembers that READY listed the guild as unavailable.
      expect(calls.map(([event]) => event)).toEqual(
        mode === "none" ? ["guildCreate"] : ["guildCreate", "guildAvailable"],
      );
      for (const [, guild] of calls) {
        expect((guild as Guild).id).toBe(guildId);
        expect((guild as Guild).available).toBe(true);
      }
    });

    test("GIVEN a GUILD_CREATE for a guild never cached THEN only guildCreate is emitted", async () => {
      const client = createClient(cacheModes[mode]());
      const calls = recordGuildEvents(client);

      await dispatch(client, GatewayDispatchEvents.GuildCreate, newGuild);

      expect(calls.map(([event]) => event)).toEqual(["guildCreate"]);
    });

    test("GIVEN an outage of a cached guild THEN guildDelete and guildUnavailable are emitted", async () => {
      const client = createClient(cacheModes[mode]());
      await dispatch(client, GatewayDispatchEvents.GuildCreate, newGuild);
      const calls = recordGuildEvents(client);

      await dispatch(client, GatewayDispatchEvents.GuildDelete, { id: guildId, unavailable: true });

      expect(calls.map(([event]) => event)).toEqual(
        mode === "none" ? ["guildDelete"] : ["guildDelete", "guildUnavailable"],
      );
      if (mode !== "none") {
        const unavailable = calls[1]![1] as Guild;
        expect(unavailable.id).toBe(guildId);
        expect(unavailable.available).toBe(false);
      }

      // The guild comes back.
      const mark = calls.length;
      await dispatch(client, GatewayDispatchEvents.GuildCreate, newGuild);
      expect(calls.slice(mark).map(([event]) => event)).toEqual(
        mode === "none" ? ["guildCreate"] : ["guildCreate", "guildAvailable"],
      );
    });

    test("GIVEN an outage of an uncached guild THEN only guildDelete is emitted", async () => {
      const client = createClient(cacheModes[mode]());
      const calls = recordGuildEvents(client);

      await dispatch(client, GatewayDispatchEvents.GuildDelete, { id: guildId, unavailable: true });

      expect(calls.map(([event]) => event)).toEqual(["guildDelete"]);
    });

    test("GIVEN the bot leaves a cached guild THEN only guildDelete is emitted", async () => {
      const client = createClient(cacheModes[mode]());
      await dispatch(client, GatewayDispatchEvents.GuildCreate, newGuild);
      const calls = recordGuildEvents(client);

      await dispatch(client, GatewayDispatchEvents.GuildDelete, { id: guildId });

      expect(calls.map(([event]) => event)).toEqual(["guildDelete"]);
    });
  },
);
