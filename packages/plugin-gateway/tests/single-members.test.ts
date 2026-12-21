import {
  AuditLogEvent,
  ChannelType,
  GuildScheduledEventEntityType,
  GuildScheduledEventPrivacyLevel,
  GuildScheduledEventStatus,
  MessageType,
  OAuth2Scopes,
  PermissionFlagsBits,
  ThreadMemberFlags,
  WebhookType,
  type APIUser,
} from "discord-api-types/v10";
import { afterEach, describe, expect, test, vi } from "vitest";
import {
  DMChannel,
  GatewayClient,
  GuildAuditLogsEntry,
  GuildInviteManager,
  GuildPreview,
  GuildPreviewEmoji,
  GuildScheduledEvent,
  Message,
  PublicThreadChannel,
  ThreadMember,
  ThreadMemberFlagsBitField,
  User,
  Webhook,
} from "../src/index.js";

const botId = "266624760782258186";
const guildId = "100000000000000010";
const channelId = "200000000000000020";

function user(id: string, extra: Partial<APIUser> = {}): APIUser {
  return {
    id,
    username: `user-${id}`,
    discriminator: "0",
    global_name: null,
    avatar: null,
    ...extra,
  };
}

function createClient() {
  return new GatewayClient({
    discordPublicKey: "0".repeat(64),
    discordToken: "test-token",
    clientId: botId,
    intents: 0,
  });
}

function scheduledEvent(extra: Record<string, unknown> = {}) {
  return new GuildScheduledEvent({
    id: "400000000000000040",
    guild_id: guildId,
    channel_id: channelId,
    creator_id: botId,
    name: "Howl",
    scheduled_start_time: "2026-12-31T00:00:00.000Z",
    scheduled_end_time: null,
    privacy_level: GuildScheduledEventPrivacyLevel.GuildOnly,
    status: GuildScheduledEventStatus.Scheduled,
    entity_type: GuildScheduledEventEntityType.Voice,
    entity_id: null,
    entity_metadata: null,
    ...extra,
  } as never);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("GatewayClient members", () => {
  test("GIVEN the client is not ready THEN uptime is null, else the time since it became ready", () => {
    const client = createClient();
    expect(client.uptime).toBeNull();

    client.clientReadyTimestamp = Date.now() - 5_000;
    expect(client.uptime).toBeGreaterThanOrEqual(5_000);
    expect(client.uptime).toBeLessThan(6_000);
  });

  test("GIVEN scopes THEN generateInvite builds the OAuth2 URL like discord.js", () => {
    const client = createClient();
    const url = new URL(
      client.generateInvite({
        scopes: [OAuth2Scopes.Bot, OAuth2Scopes.ApplicationsCommands],
        permissions: PermissionFlagsBits.SendMessages | PermissionFlagsBits.ViewChannel,
        guild: guildId,
        disableGuildSelect: true,
      }),
    );

    expect(`${url.origin}${url.pathname}`).toBe("https://discord.com/api/oauth2/authorize");
    expect(url.searchParams.get("client_id")).toBe(botId);
    expect(url.searchParams.get("scope")).toBe("bot applications.commands");
    expect(url.searchParams.get("permissions")).toBe(
      String(PermissionFlagsBits.SendMessages | PermissionFlagsBits.ViewChannel),
    );
    expect(url.searchParams.get("guild_id")).toBe(guildId);
    expect(url.searchParams.get("disable_guild_select")).toBe("true");
  });

  test("GIVEN invalid scopes THEN generateInvite throws like discord.js", () => {
    const client = createClient();
    expect(() => client.generateInvite({ scopes: [OAuth2Scopes.Identify] })).toThrow(
      expect.objectContaining({ code: "InvalidMissingScopes" }),
    );
    expect(() =>
      client.generateInvite({
        scopes: [OAuth2Scopes.ApplicationsCommands],
        permissions: PermissionFlagsBits.SendMessages,
      }),
    ).toThrow(expect.objectContaining({ code: "InvalidScopesWithPermissions" }));
    expect(() =>
      client.generateInvite({ scopes: [OAuth2Scopes.Bot, "nope" as OAuth2Scopes] }),
    ).toThrow(expect.objectContaining({ code: "InvalidElement" }));
  });

  test("GIVEN a guild or its ID THEN fetchGuildPreview fetches its preview", async () => {
    const client = createClient();
    const preview = new GuildPreview({ id: guildId, emojis: [], stickers: [] } as never);
    const fetchPreview = vi.spyOn(client.guilds, "fetchPreview").mockResolvedValue(preview);

    await expect(client.fetchGuildPreview(guildId)).resolves.toBe(preview);
    await expect(client.fetchGuildPreview({ id: guildId })).resolves.toBe(preview);
    expect(fetchPreview).toHaveBeenCalledWith(guildId);
  });

  test("GIVEN a webhook ID THEN deleteWebhook deletes it, with its token and the reason", async () => {
    const client = createClient();
    const remove = vi.spyOn(client.webhooks, "delete").mockResolvedValue();

    await client.deleteWebhook("500000000000000050", { token: "secret", reason: "cleanup" });
    expect(remove).toHaveBeenCalledWith("500000000000000050", {
      token: "secret",
      reason: "cleanup",
    });
  });
});

describe("guild members", () => {
  test("GIVEN fetchVanityData THEN vanityURLUses is set, null before", async () => {
    const client = createClient();
    await client.cache!.guilds.set(guildId, {
      id: guildId,
      name: "Pack",
      owner_id: botId,
      features: [],
      icon: null,
    } as never);
    const guild = (await client.guilds.cache.get(guildId))!;
    vi.spyOn(client.guilds, "fetchVanityData").mockResolvedValue({ code: "pack", uses: 42 });

    expect(guild.vanityURLUses).toBeNull();
    await guild.fetchVanityData();
    expect(guild.vanityURLCode).toBe("pack");
    expect(guild.vanityURLUses).toBe(42);
    expect(guild.toJSON()).not.toHaveProperty("vanity_url_uses");
  });

  test("GIVEN a scheduled event THEN createInviteURL invites to its channel and links the event", async () => {
    createClient();
    const create = vi
      .spyOn(GuildInviteManager.prototype, "create")
      .mockResolvedValue({ code: "howl" } as never);
    const event = scheduledEvent();

    await expect(event.createInviteURL({ maxAge: 60 })).resolves.toBe(
      `https://discord.gg/howl?event=${event.id}`,
    );
    expect(create).toHaveBeenCalledWith(channelId, { maxAge: 60 });
  });

  test("GIVEN an external scheduled event THEN createInviteURL needs a channel", async () => {
    createClient();
    const create = vi
      .spyOn(GuildInviteManager.prototype, "create")
      .mockResolvedValue({ code: "howl" } as never);
    const external = scheduledEvent({
      channel_id: null,
      entity_type: GuildScheduledEventEntityType.External,
    });

    await expect(external.createInviteURL()).rejects.toMatchObject({
      code: "InviteOptionsMissingChannel",
    });
    await external.createInviteURL({ channel: { id: "200000000000000099" } });
    expect(create).toHaveBeenCalledWith("200000000000000099", {});
  });

  test("GIVEN setImage THEN it edits the event's image", async () => {
    createClient();
    const event = scheduledEvent();
    const edit = vi.spyOn(event, "edit").mockResolvedValue(event);

    await event.setImage("data:image/png;base64,AA==", "cover");
    expect(edit).toHaveBeenCalledWith({ image: "data:image/png;base64,AA==", reason: "cover" });
  });

  test("GIVEN an audit log entry THEN isAction compares its action", () => {
    const entry = new GuildAuditLogsEntry({
      id: "800000000000000080",
      guild_id: guildId,
      action_type: AuditLogEvent.MemberKick,
      target_id: botId,
      user_id: botId,
      changes: [],
    } as never);

    expect(entry.isAction(AuditLogEvent.MemberKick)).toBe(true);
    expect(entry.isAction(AuditLogEvent.MemberBanAdd)).toBe(false);
  });

  test("GIVEN a guild preview THEN its emojis are GuildPreviewEmojis with their role IDs", () => {
    const preview = new GuildPreview({
      id: guildId,
      name: "Pack",
      emojis: [
        {
          id: "900000000000000090",
          name: "howl",
          roles: ["700000000000000070"],
          animated: false,
          available: true,
          managed: false,
          require_colons: true,
        },
      ],
      stickers: [],
    } as never);

    const [emoji] = preview.emojis;
    expect(emoji).toBeInstanceOf(GuildPreviewEmoji);
    expect(emoji!.id).toBe("900000000000000090");
    expect(emoji!.name).toBe("howl");
    expect(emoji!.roles).toEqual(["700000000000000070"]);
    expect(emoji!.guildId).toBe(guildId);
    expect(emoji!.requiresColons).toBe(true);
    expect(emoji!.available).toBe(true);
    expect(emoji!.managed).toBe(false);
  });
});

describe("message, channel and webhook members", () => {
  function message(extra: Record<string, unknown> = {}) {
    return new Message({
      id: "300000000000000030",
      channel_id: channelId,
      author: user(botId),
      content: "",
      timestamp: "2026-01-01T00:00:00.000Z",
      edited_timestamp: null,
      tts: false,
      mention_everyone: false,
      mentions: [],
      mention_roles: [],
      attachments: [],
      embeds: [],
      pinned: false,
      type: MessageType.UserJoin,
      ...extra,
    } as never);
  }

  test("GIVEN a message with an actor THEN actor is that user, null otherwise", () => {
    createClient();
    const joined = message({ actor: user("600000000000000060") });
    expect(joined.actor).toBeInstanceOf(User);
    expect(joined.actor?.id).toBe("600000000000000060");
    expect(message().actor).toBeNull();
  });

  test("GIVEN a message with an application THEN groupActivityApplication is that application, null otherwise", () => {
    createClient();
    const invited = message({ application: { id: "110000000000000011", name: "Howl Party" } });
    expect(invited.groupActivityApplication?.id).toBe("110000000000000011");
    expect(invited.groupActivityApplication?.name).toBe("Howl Party");
    expect(message().groupActivityApplication).toBeNull();
  });

  test("GIVEN a webhook THEN isUserCreated is true only for an incoming webhook a user made", () => {
    createClient();
    const webhook = (type: WebhookType, owner?: APIUser) =>
      new Webhook({ id: "500000000000000050", type, channel_id: channelId, user: owner } as never);

    expect(webhook(WebhookType.Incoming, user("600000000000000060")).isUserCreated()).toBe(true);
    expect(
      webhook(WebhookType.Incoming, user("600000000000000061", { bot: true })).isUserCreated(),
    ).toBe(false);
    expect(webhook(WebhookType.Incoming).isUserCreated()).toBe(false);
    expect(webhook(WebhookType.ChannelFollower, user("600000000000000060")).isUserCreated()).toBe(
      false,
    );
  });

  test("GIVEN a DM channel THEN recipientIds lists its recipients", () => {
    createClient();
    const dm = new DMChannel({
      id: channelId,
      type: ChannelType.DM,
      recipients: [user("600000000000000060")],
    } as never);
    expect(dm.recipientIds).toEqual(["600000000000000060"]);
    expect(new DMChannel({ id: channelId, type: ChannelType.DM } as never).recipientIds).toEqual(
      [],
    );
  });

  test("GIVEN a thread THEN archivedAt is the date of its archive timestamp", () => {
    createClient();
    const thread = new PublicThreadChannel({
      id: "300000000000000031",
      type: ChannelType.PublicThread,
      guild_id: guildId,
      parent_id: channelId,
      thread_metadata: {
        archived: true,
        locked: false,
        auto_archive_duration: 60,
        archive_timestamp: "2026-01-01T00:00:00.000Z",
      },
    } as never);
    expect(thread.archivedAt).toEqual(new Date("2026-01-01T00:00:00.000Z"));
  });

  test("GIVEN a thread member THEN flags is a ThreadMemberFlagsBitField", () => {
    createClient();
    const member = new ThreadMember({
      id: "300000000000000031",
      user_id: botId,
      join_timestamp: "2026-01-01T00:00:00.000Z",
      flags: ThreadMemberFlags.HasInteracted | ThreadMemberFlags.AllMessages,
    } as never);

    expect(member.flags).toBeInstanceOf(ThreadMemberFlagsBitField);
    expect(member.flags.has(ThreadMemberFlags.HasInteracted)).toBe(true);
    expect(member.flags.has(ThreadMemberFlags.NoMessages)).toBe(false);
    expect(member.toJSON().flags).toBe(
      ThreadMemberFlags.HasInteracted | ThreadMemberFlags.AllMessages,
    );
  });
});
