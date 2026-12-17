import { GatewayClient } from "@wolfstar/plugin-gateway";
import { afterEach, describe, expect, test, vi } from "vitest";
import { createVoiceAdapter } from "../src/index";

const BOT_ID = "266624760782258186";
// `(guild >> 22) % 2`: shard 0 and shard 1.
const GUILD_ON_SHARD_0 = "4194304000"; // 1000 << 22
const GUILD_ON_SHARD_1 = "4198498304"; // 1001 << 22

const clients: GatewayClient[] = [];

function createClient(shards: { count: number; ids: number[] } = { count: 2, ids: [0, 1] }) {
  const client = new GatewayClient({
    discordPublicKey: "0".repeat(64),
    discordToken: "test-token",
    clientId: BOT_ID,
    intents: 0,
    cache: null,
  });
  clients.push(client);
  vi.spyOn(client.gateway, "getShardCount").mockResolvedValue(shards.count);
  vi.spyOn(client.gateway, "getShardIds").mockResolvedValue(shards.ids);
  const send = vi.spyOn(client.gateway, "send").mockResolvedValue(undefined);
  return { client, send };
}

function createMethods() {
  return { destroy: vi.fn(), onVoiceServerUpdate: vi.fn(), onVoiceStateUpdate: vi.fn() };
}

function dispatch(client: GatewayClient, t: string, d: Record<string, unknown>, shardId = 0) {
  // `WebSocketShardEvents.Dispatch` of `@discordjs/ws`.
  client.gateway.emit("dispatch" as never, { op: 0, s: 1, t, d } as never, shardId as never);
}

afterEach(() => {
  vi.restoreAllMocks();
  clients.length = 0;
});

describe("event routing", () => {
  test("GIVEN the voice state of the bot THEN it reaches the connection of the guild only", async () => {
    const { client } = createClient();
    const voice = createVoiceAdapter(client);
    const target = createMethods();
    const other = createMethods();
    voice.adapterCreator(GUILD_ON_SHARD_0)(target);
    voice.adapterCreator(GUILD_ON_SHARD_1)(other);

    const state = {
      guild_id: GUILD_ON_SHARD_0,
      user_id: BOT_ID,
      channel_id: "20",
      session_id: "s",
    };
    dispatch(client, "VOICE_STATE_UPDATE", state);
    await client.idle();

    expect(target.onVoiceStateUpdate).toHaveBeenCalledExactlyOnceWith(state);
    expect(other.onVoiceStateUpdate).not.toHaveBeenCalled();
  });

  test("GIVEN the voice state of another member THEN the connection ignores it", async () => {
    const { client } = createClient();
    const methods = createMethods();
    createVoiceAdapter(client).adapterCreator(GUILD_ON_SHARD_0)(methods);

    dispatch(client, "VOICE_STATE_UPDATE", {
      guild_id: GUILD_ON_SHARD_0,
      user_id: "1",
      channel_id: "20",
      session_id: "s",
    });
    await client.idle();

    expect(methods.onVoiceStateUpdate).not.toHaveBeenCalled();
  });

  test("GIVEN a voice server update THEN it reaches the connection of its guild", async () => {
    const { client } = createClient();
    const methods = createMethods();
    createVoiceAdapter(client).adapterCreator(GUILD_ON_SHARD_0)(methods);

    const server = { guild_id: GUILD_ON_SHARD_0, token: "t", endpoint: "example.discord.media" };
    dispatch(client, "VOICE_SERVER_UPDATE", server);
    dispatch(client, "VOICE_SERVER_UPDATE", { ...server, guild_id: GUILD_ON_SHARD_1 });
    await client.idle();

    expect(methods.onVoiceServerUpdate).toHaveBeenCalledExactlyOnceWith(server);
  });
});

describe("sendPayload", () => {
  test("GIVEN a payload THEN it goes to the shard that owns the guild", async () => {
    const { client, send } = createClient();
    const voice = createVoiceAdapter(client);
    const payload = { op: 4, d: { guild_id: GUILD_ON_SHARD_1, channel_id: "20" } };

    const adapter = voice.adapterCreator(GUILD_ON_SHARD_1)(createMethods());
    expect(adapter.sendPayload(payload)).toBe(true);
    await vi.waitFor(() => expect(send).toHaveBeenCalledExactlyOnceWith(1, payload));

    // The shard layout is known by now: the next payload is sent right away.
    adapter.sendPayload(payload);
    expect(send).toHaveBeenCalledTimes(2);
  });

  test("GIVEN a guild whose shard another process owns THEN the connection is destroyed and nothing is sent", async () => {
    const { client, send } = createClient({ count: 2, ids: [0] });
    const methods = createMethods();
    const adapter = createVoiceAdapter(client).adapterCreator(GUILD_ON_SHARD_1)(methods);

    adapter.sendPayload({ op: 4, d: {} });
    await vi.waitFor(() => expect(methods.destroy).toHaveBeenCalledOnce());
    // Known now, so the answer is `false` right away.
    expect(adapter.sendPayload({ op: 4, d: {} })).toBe(false);
    expect(send).not.toHaveBeenCalled();
  });

  test("GIVEN the shards cannot be resolved THEN the connection is destroyed", async () => {
    const { client } = createClient();
    vi.spyOn(client.gateway, "getShardCount").mockRejectedValue(new Error("offline"));
    vi.spyOn(client.logger, "error").mockImplementation(() => {});
    const methods = createMethods();

    createVoiceAdapter(client)
      .adapterCreator(GUILD_ON_SHARD_0)(methods)
      .sendPayload({ op: 4, d: {} });

    await vi.waitFor(() => expect(methods.destroy).toHaveBeenCalledOnce());
  });
});

describe("cleanup", () => {
  test("GIVEN the bot leaves the guild THEN the connection is destroyed and no longer receives events", async () => {
    const { client } = createClient();
    const methods = createMethods();
    createVoiceAdapter(client).adapterCreator(GUILD_ON_SHARD_0)(methods);

    dispatch(client, "GUILD_DELETE", { id: GUILD_ON_SHARD_0 });
    await client.idle();
    dispatch(client, "VOICE_SERVER_UPDATE", {
      guild_id: GUILD_ON_SHARD_0,
      token: "t",
      endpoint: "e",
    });
    await client.idle();

    expect(methods.destroy).toHaveBeenCalledOnce();
    expect(methods.onVoiceServerUpdate).not.toHaveBeenCalled();
  });

  test("GIVEN a guild outage THEN the connection stays", async () => {
    const { client } = createClient();
    const methods = createMethods();
    createVoiceAdapter(client).adapterCreator(GUILD_ON_SHARD_0)(methods);

    dispatch(client, "GUILD_DELETE", { id: GUILD_ON_SHARD_0, unavailable: true });
    await client.idle();

    expect(methods.destroy).not.toHaveBeenCalled();
  });

  test("GIVEN the library destroys a connection THEN it receives no more events", async () => {
    const { client } = createClient();
    const methods = createMethods();
    const adapter = createVoiceAdapter(client).adapterCreator(GUILD_ON_SHARD_0)(methods);

    adapter.destroy();
    dispatch(client, "VOICE_SERVER_UPDATE", {
      guild_id: GUILD_ON_SHARD_0,
      token: "t",
      endpoint: "e",
    });
    await client.idle();

    expect(methods.onVoiceServerUpdate).not.toHaveBeenCalled();
  });

  test("GIVEN a newer connection in the guild THEN destroying the old one keeps the new one", async () => {
    const { client } = createClient();
    const voice = createVoiceAdapter(client);
    const older = createMethods();
    const newer = createMethods();
    const olderAdapter = voice.adapterCreator(GUILD_ON_SHARD_0)(older);
    voice.adapterCreator(GUILD_ON_SHARD_0)(newer);

    olderAdapter.destroy();
    dispatch(client, "VOICE_SERVER_UPDATE", {
      guild_id: GUILD_ON_SHARD_0,
      token: "t",
      endpoint: "e",
    });
    await client.idle();

    expect(newer.onVoiceServerUpdate).toHaveBeenCalledOnce();
    expect(older.onVoiceServerUpdate).not.toHaveBeenCalled();
  });

  test("GIVEN the client is destroyed THEN every connection is destroyed and the listeners are gone", async () => {
    const { client } = createClient();
    vi.spyOn(client.gateway, "destroy").mockResolvedValue(undefined);
    const voice = createVoiceAdapter(client);
    const first = createMethods();
    const second = createMethods();
    voice.adapterCreator(GUILD_ON_SHARD_0)(first);
    voice.adapterCreator(GUILD_ON_SHARD_1)(second);
    const listeners = ["raw", "voiceServerUpdate", "guildDelete"] as const;
    for (const name of listeners) expect(client.listenerCount(name)).toBeGreaterThan(0);

    await client.destroy();

    expect(first.destroy).toHaveBeenCalledOnce();
    expect(second.destroy).toHaveBeenCalledOnce();
    for (const name of listeners) expect(client.listenerCount(name)).toBe(0);
  });
});
