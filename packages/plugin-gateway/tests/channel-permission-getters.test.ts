import { createInMemoryCache, memberKey, roleKey, threadMemberKey } from "@wolfstar/plugin-cache";
import {
  ChannelType,
  OverwriteType,
  PermissionFlagsBits,
  type APIOverwrite,
  type APIUser,
} from "discord-api-types/v10";
import { describe, expect, test } from "vitest";
import {
  GatewayClient,
  PermissionsBitField,
  type CategoryChannel,
  type GatewayClientOptions,
  type GuildMember,
  type PrivateThreadChannel,
  type PublicThreadChannel,
  type StageChannel,
  type TextChannel,
  type VoiceChannel,
} from "../src/index.js";
import { createAsyncCache } from "./fixtures/asyncCache.js";

const botId = "266624760782258186";
const guildId = "100000000000000010";
const ownerId = "600000000000000001";
const otherId = "600000000000000002";
const senderRoleId = "700000000000000071";
const modRoleId = "700000000000000072";
const adminRoleId = "700000000000000073";
const openId = "200000000000000020";
const hiddenId = "200000000000000021";
const rulesId = "200000000000000022";
const voiceId = "200000000000000023";
const lockedVoiceId = "200000000000000024";
const stageId = "200000000000000025";
const categoryId = "200000000000000026";
const publicThreadId = "300000000000000030";
const privateThreadId = "300000000000000031";
const lockedThreadId = "300000000000000032";
const archivedThreadId = "300000000000000033";
const ownThreadId = "300000000000000034";
const joinedThreadId = "300000000000000035";

const flags = PermissionFlagsBits;
const deny = (id: string, bits: bigint): APIOverwrite => ({
  id,
  type: OverwriteType.Role,
  allow: "0",
  deny: String(bits),
});

function user(id: string): APIUser {
  return { id, username: `user-${id}`, discriminator: "0", global_name: null, avatar: null };
}

function role(id: string, position: number, permissions: bigint) {
  return {
    id,
    name: `role-${position}`,
    color: 0,
    colors: { primary_color: 0, secondary_color: null, tertiary_color: null },
    hoist: false,
    position,
    permissions: String(permissions),
    managed: false,
    mentionable: false,
    flags: 0,
  };
}

function thread(
  id: string,
  type: ChannelType.PublicThread | ChannelType.PrivateThread,
  { archived = false, locked = false, owner = otherId } = {},
) {
  return {
    id,
    type,
    name: `thread-${id}`,
    guild_id: guildId,
    parent_id: openId,
    owner_id: owner,
    thread_metadata: {
      archived,
      locked,
      auto_archive_duration: 60,
      archive_timestamp: "2026-01-01T00:00:00.000Z",
    },
  };
}

function createClient(options: Pick<GatewayClientOptions, "cache"> = {}) {
  return new GatewayClient({
    discordPublicKey: "0".repeat(64),
    discordToken: "test-token",
    clientId: botId,
    intents: 0,
    ...options,
  });
}

interface SeedOptions {
  botRoles?: string[] | null;
  timedOut?: boolean;
}

async function seed(
  client: GatewayClient,
  { botRoles = [modRoleId], timedOut = false }: SeedOptions = {},
) {
  const cache = client.cache!;
  await cache.guilds.set(guildId, {
    id: guildId,
    name: "Pack",
    owner_id: ownerId,
    rules_channel_id: rulesId,
    features: [],
    icon: null,
  } as never);

  await cache.roles.set(roleKey(guildId, guildId), role(guildId, 0, flags.ViewChannel) as never);
  await cache.roles.set(
    roleKey(guildId, senderRoleId),
    role(senderRoleId, 1, flags.SendMessagesInThreads | flags.Connect | flags.Speak) as never,
  );
  await cache.roles.set(
    roleKey(guildId, modRoleId),
    role(
      modRoleId,
      2,
      flags.ManageChannels |
        flags.ManageThreads |
        flags.SendMessagesInThreads |
        flags.Connect |
        flags.Speak,
    ) as never,
  );
  await cache.roles.set(
    roleKey(guildId, adminRoleId),
    role(adminRoleId, 3, flags.Administrator) as never,
  );

  const channels: [string, ChannelType, APIOverwrite[]][] = [
    [openId, ChannelType.GuildText, []],
    [hiddenId, ChannelType.GuildText, [deny(guildId, flags.ViewChannel)]],
    [rulesId, ChannelType.GuildText, []],
    [voiceId, ChannelType.GuildVoice, []],
    [lockedVoiceId, ChannelType.GuildVoice, [deny(guildId, flags.Connect)]],
    [stageId, ChannelType.GuildStageVoice, []],
    [categoryId, ChannelType.GuildCategory, []],
  ];
  for (const [id, type, overwrites] of channels) {
    await cache.channels.set(id, {
      id,
      type,
      name: `channel-${id}`,
      guild_id: guildId,
      permission_overwrites: overwrites,
    } as never);
  }

  const threads = [
    thread(publicThreadId, ChannelType.PublicThread),
    thread(privateThreadId, ChannelType.PrivateThread),
    thread(lockedThreadId, ChannelType.PublicThread, { archived: true, locked: true }),
    thread(archivedThreadId, ChannelType.PublicThread, { archived: true }),
    thread(ownThreadId, ChannelType.PublicThread, { owner: botId }),
    thread(joinedThreadId, ChannelType.PrivateThread),
  ];
  for (const each of threads) await cache.threads.set(each.id, each as never);
  await cache.threadMembers.set(threadMemberKey(joinedThreadId, botId), {
    id: joinedThreadId,
    user_id: botId,
    join_timestamp: "2026-01-01T00:00:00.000Z",
    flags: 0,
  } as never);

  const members: [string, string[]][] = [
    [ownerId, []],
    [otherId, [senderRoleId]],
  ];
  if (botRoles) members.push([botId, botRoles]);
  for (const [id, roles] of members) {
    await cache.users.set(id, user(id) as never);
    await cache.members.set(memberKey(guildId, id), {
      user: user(id),
      roles,
      joined_at: "2026-01-01T00:00:00.000Z",
      deaf: false,
      mute: false,
      flags: 0,
      guild_id: guildId,
      communication_disabled_until:
        id === botId && timedOut ? new Date(Date.now() + 60_000).toISOString() : null,
    } as never);
  }
}

async function channelOf<T>(client: GatewayClient, id: string): Promise<T> {
  return (await client.channels.cache.get(id)) as T;
}

async function threadOf<T = PublicThreadChannel>(client: GatewayClient, id: string): Promise<T> {
  return (await client.threads.cache.get(id)) as T;
}

async function memberOf(client: GatewayClient, id: string): Promise<GuildMember> {
  return (await client.members.cache.get(client.members.resolveKey(guildId, id)))!;
}

async function seeded(
  options: () => Pick<GatewayClientOptions, "cache">,
  seedOptions?: SeedOptions,
) {
  const client = createClient(options());
  await seed(client, seedOptions);
  return client;
}

const synchronousModes = [
  ["the default cache of instances", () => ({})],
  ["an in-memory store", () => ({ cache: createInMemoryCache() })],
] as const;

describe.each(synchronousModes)("guild channel permission getters with %s", (_, options) => {
  test("GIVEN the channel overwrites THEN viewable follows ViewChannel", async () => {
    const client = await seeded(options);
    expect((await channelOf<TextChannel>(client, openId)).viewable).toBe(true);
    expect((await channelOf<TextChannel>(client, hiddenId)).viewable).toBe(false);
  });

  test("GIVEN the bot's permissions THEN manageable needs ManageChannels, and Connect for a voice channel", async () => {
    const mod = await seeded(options);
    expect((await channelOf<TextChannel>(mod, openId)).manageable).toBe(true);
    expect((await channelOf<VoiceChannel>(mod, voiceId)).manageable).toBe(true);
    expect((await channelOf<VoiceChannel>(mod, lockedVoiceId)).manageable).toBe(false);

    const plain = await seeded(options, { botRoles: [senderRoleId] });
    expect((await channelOf<TextChannel>(plain, openId)).manageable).toBe(false);
  });

  test("GIVEN a timed out bot THEN manageable is false, unless it is an administrator", async () => {
    const mod = await seeded(options, { timedOut: true });
    expect((await channelOf<TextChannel>(mod, openId)).manageable).toBe(false);

    const admin = await seeded(options, { botRoles: [adminRoleId], timedOut: true });
    expect((await channelOf<VoiceChannel>(admin, lockedVoiceId)).manageable).toBe(true);
  });

  test("GIVEN the rules channel THEN deletable is false, even when manageable", async () => {
    const client = await seeded(options);
    const rules = await channelOf<TextChannel>(client, rulesId);
    expect(rules.manageable).toBe(true);
    expect(rules.deletable).toBe(false);
    expect((await channelOf<TextChannel>(client, openId)).deletable).toBe(true);
  });

  test("GIVEN a member THEN overwritesFor splits the overwrites that apply to them", async () => {
    const client = await seeded(options);
    await client.cache!.channels.set(openId, {
      id: openId,
      type: ChannelType.GuildText,
      name: "open",
      guild_id: guildId,
      permission_overwrites: [
        deny(guildId, flags.AddReactions),
        deny(senderRoleId, flags.AttachFiles),
        deny(modRoleId, flags.EmbedLinks),
        { id: otherId, type: OverwriteType.Member, allow: String(flags.EmbedLinks), deny: "0" },
      ],
    } as never);
    const channel = await channelOf<TextChannel>(client, openId);

    const overwrites = channel.overwritesFor(await memberOf(client, otherId));
    expect(overwrites.everyone?.id).toBe(guildId);
    expect(overwrites.roles.map((overwrite) => overwrite.id)).toEqual([senderRoleId]);
    expect(overwrites.member?.id).toBe(otherId);

    const owner = channel.overwritesFor(await memberOf(client, ownerId));
    expect(owner.roles).toEqual([]);
    expect(owner.member).toBeUndefined();
  });

  test("GIVEN checkAdmin THEN memberPermissions and rolePermissions grant everything to an administrator only then", async () => {
    const client = await seeded(options, { botRoles: [adminRoleId] });
    const channel = await channelOf<TextChannel>(client, hiddenId);
    const bot = await memberOf(client, botId);
    const admin = (await client.roles.cache.get(client.roles.resolveKey(guildId, adminRoleId)))!;
    const all = new PermissionsBitField(PermissionsBitField.All).bitField;

    expect(channel.memberPermissions(bot, true).bitField).toBe(all);
    expect(channel.memberPermissions(bot, false).has(flags.ViewChannel, false)).toBe(false);
    expect(channel.memberPermissions(bot, false).has(flags.Administrator, false)).toBe(true);
    expect(channel.memberPermissions(await memberOf(client, ownerId), true).bitField).toBe(all);
    expect(channel.memberPermissions(await memberOf(client, ownerId), false).bitField).toBe(0n);
    expect(channel.rolePermissions(admin, true).bitField).toBe(all);
    expect(channel.rolePermissions(admin, false).has(flags.ViewChannel, false)).toBe(false);
    expect(channel.memberPermissions(bot, true).bitField).toBe(
      channel.permissionsFor(bot).bitField,
    );
  });

  test("GIVEN the bot's permissions THEN a voice channel is joinable and speakable with Connect and Speak", async () => {
    const mod = await seeded(options);
    const voice = await channelOf<VoiceChannel>(mod, voiceId);
    expect(voice.joinable).toBe(true);
    expect(voice.speakable).toBe(true);
    expect((await channelOf<StageChannel>(mod, stageId)).joinable).toBe(true);
    expect((await channelOf<VoiceChannel>(mod, lockedVoiceId)).joinable).toBe(false);

    const timedOut = await seeded(options, { timedOut: true });
    expect((await channelOf<VoiceChannel>(timedOut, voiceId)).joinable).toBe(false);
    expect((await channelOf<VoiceChannel>(timedOut, voiceId)).speakable).toBe(false);

    const admin = await seeded(options, { botRoles: [adminRoleId], timedOut: true });
    expect((await channelOf<VoiceChannel>(admin, lockedVoiceId)).joinable).toBe(true);
  });

  test("GIVEN a channel THEN isSendable tells whether it can send messages", async () => {
    const client = await seeded(options);
    expect((await channelOf<TextChannel>(client, openId)).isSendable()).toBe(true);
    expect((await threadOf(client, publicThreadId)).isSendable()).toBe(true);
    expect((await channelOf<CategoryChannel>(client, categoryId)).isSendable()).toBe(false);
  });

  test("GIVEN the bot is not cached THEN the getters throw GuildUncachedMe", async () => {
    const client = await seeded(options, { botRoles: null });
    const channel = await channelOf<TextChannel>(client, openId);
    expect(() => channel.viewable).toThrow(expect.objectContaining({ code: "GuildUncachedMe" }));
    expect(() => channel.manageable).toThrow(expect.objectContaining({ code: "GuildUncachedMe" }));
  });
});

describe.each(synchronousModes)("thread permission getters with %s", (_, options) => {
  test("GIVEN a public thread THEN the bot can view, join and send with the parent's permissions", async () => {
    const client = await seeded(options, { botRoles: [senderRoleId] });
    const open = await threadOf(client, publicThreadId);
    expect(open.viewable).toBe(true);
    expect(open.joinable).toBe(true);
    expect(open.sendable).toBe(true);
    expect(open.manageable).toBe(false);
    expect(open.editable).toBe(false);
    expect(open.unarchivable).toBe(false);
  });

  test("GIVEN a private thread THEN joining and sending need ManageThreads, unless the bot joined", async () => {
    const sender = await seeded(options, { botRoles: [senderRoleId] });
    const closed = await threadOf<PrivateThreadChannel>(sender, privateThreadId);
    expect(closed.joinable).toBe(false);
    expect(closed.sendable).toBe(false);
    const joined = await threadOf<PrivateThreadChannel>(sender, joinedThreadId);
    expect(joined.joined).toBe(true);
    expect(joined.joinable).toBe(false);
    expect(joined.sendable).toBe(true);

    const mod = await seeded(options);
    const managed = await threadOf<PrivateThreadChannel>(mod, privateThreadId);
    expect(managed.joinable).toBe(true);
    expect(managed.sendable).toBe(true);
    expect(managed.manageable).toBe(true);
  });

  test("GIVEN an archived thread THEN unarchivable needs sendable, and ManageThreads when locked", async () => {
    const sender = await seeded(options, { botRoles: [senderRoleId] });
    expect((await threadOf(sender, archivedThreadId)).unarchivable).toBe(true);
    expect((await threadOf(sender, archivedThreadId)).joinable).toBe(false);
    expect((await threadOf(sender, lockedThreadId)).sendable).toBe(false);
    expect((await threadOf(sender, lockedThreadId)).unarchivable).toBe(false);

    const mod = await seeded(options);
    expect((await threadOf(mod, lockedThreadId)).unarchivable).toBe(true);
  });

  test("GIVEN a thread the bot started THEN it is editable without ManageThreads", async () => {
    const client = await seeded(options, { botRoles: [senderRoleId] });
    expect((await threadOf(client, ownThreadId)).editable).toBe(true);
  });

  test("GIVEN a timed out bot THEN sendable is false, unless it is an administrator", async () => {
    const timedOut = await seeded(options, { botRoles: [senderRoleId], timedOut: true });
    expect((await threadOf(timedOut, publicThreadId)).sendable).toBe(false);

    const admin = await seeded(options, { botRoles: [adminRoleId], timedOut: true });
    expect((await threadOf(admin, lockedThreadId)).sendable).toBe(true);
  });
});

describe("channel permission getters with an asynchronous cache", () => {
  test("GIVEN an asynchronous cache THEN the getters are promises resolving like the synchronous caches", async () => {
    const client = createClient({ cache: createAsyncCache() });
    await seed(client);
    const text = await channelOf<TextChannel>(client, rulesId);
    const voice = await channelOf<VoiceChannel>(client, lockedVoiceId);
    const open = await threadOf(client, publicThreadId);
    const bot = await memberOf(client, botId);

    const reads: [string, unknown, unknown][] = [
      ["viewable", text.viewable, true],
      ["manageable", text.manageable, true],
      ["deletable", text.deletable, false],
      ["joinable", voice.joinable, false],
      ["speakable", voice.speakable, true],
      ["thread.sendable", open.sendable, true],
      ["thread.unarchivable", open.unarchivable, false],
      [
        "memberPermissions",
        (text.memberPermissions(bot, true) as unknown as Promise<PermissionsBitField>).then(
          (value) => value.has(flags.ManageChannels),
        ),
        true,
      ],
    ];
    for (const [name, value, expected] of reads) {
      expect(value, name).toBeInstanceOf(Promise);
      expect(await value, name).toBe(expected);
    }
  });
});
