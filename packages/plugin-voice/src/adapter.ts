import type {
  DiscordGatewayAdapterCreator,
  DiscordGatewayAdapterLibraryMethods,
} from "@discordjs/voice";
import type { GatewayClient } from "@wolfstar/plugin-gateway";

/**
 * The slice of a {@link GatewayClient} the adapter needs.
 */
export type VoiceAdapterClient = Pick<
  GatewayClient,
  "addDestroyHook" | "application" | "gateway" | "logger" | "off" | "on"
>;

/**
 * The voice adapter of one `GatewayClient`, see {@link createVoiceAdapter}.
 */
export interface VoiceAdapter {
  /**
   * Builds the `adapterCreator` of `joinVoiceChannel` for a guild.
   *
   * @remarks
   * The creator can be used once per voice connection. The adapter keeps one connection per guild, like
   * `@discordjs/voice` does: a new connection in the same guild replaces the previous one.
   *
   * @param guildId The ID of the guild the connection joins.
   */
  adapterCreator(guildId: string): DiscordGatewayAdapterCreator;

  /**
   * Destroys the connections of every guild, and stops listening to the client. Also runs when the client is
   * destroyed.
   */
  dispose(): void;
}

interface ShardLayout {
  readonly count: number;
  readonly ids: ReadonlySet<number>;
}

/**
 * The ID of the shard a guild lives on, `(guildId >> 22) % shardCount`.
 */
function shardIdOf(guildId: string, shardCount: number): number {
  return Number((BigInt(guildId) >> 22n) % BigInt(shardCount));
}

/**
 * Connects `@discordjs/voice` to a `GatewayClient`.
 *
 * @remarks
 * The adapter relays the `VOICE_STATE_UPDATE` of the bot and the `VOICE_SERVER_UPDATE` of a guild to its voice
 * connection, and sends the voice state updates of the connection to the shard that owns the guild. It destroys the
 * connection of a guild the bot leaves.
 *
 * Voice events only reach the process that owns the shard of the guild. If the shard runs in another process (with
 * `@wolfstar/plugin-sharder`), the payload is not sent: `sendPayload` returns `false` and the voice connection
 * disconnects. Create the voice connection in the process that owns the guild's shard.
 *
 * @param client The `GatewayClient` to listen to and send through.
 *
 * @example
 * ```ts
 * import { joinVoiceChannel } from '@discordjs/voice';
 * import { createVoiceAdapter } from '@wolfstar/plugin-voice';
 *
 * const voice = createVoiceAdapter(client);
 * const connection = joinVoiceChannel({
 *   channelId,
 *   guildId,
 *   adapterCreator: voice.adapterCreator(guildId)
 * });
 * ```
 */
export function createVoiceAdapter(client: VoiceAdapterClient): VoiceAdapter {
  const connections = new Map<string, DiscordGatewayAdapterLibraryMethods>();

  let layout: ShardLayout | undefined;
  let pendingLayout: Promise<ShardLayout> | undefined;

  function resolveLayout(): Promise<ShardLayout> {
    pendingLayout ??= Promise.all([
      client.gateway.getShardCount(),
      client.gateway.getShardIds(),
    ]).then(
      ([count, ids]) => (layout = { count, ids: new Set(ids) }),
      (error: unknown) => {
        pendingLayout = undefined;
        throw error;
      },
    );
    return pendingLayout;
  }

  const onRaw: Parameters<VoiceAdapterClient["on"]>[1] = (payload: any) => {
    if (payload.t !== "VOICE_STATE_UPDATE") return;

    const { guild_id: guildId, user_id: userId } = payload.d;
    // The voice state of another member is not about a voice connection of this bot.
    if (guildId === undefined || userId !== client.application.id) return;
    connections.get(guildId)?.onVoiceStateUpdate(payload.d);
  };

  const onVoiceServerUpdate: Parameters<VoiceAdapterClient["on"]>[1] = (data: any) => {
    connections.get(data.guild_id)?.onVoiceServerUpdate(data);
  };

  const onGuildDelete: Parameters<VoiceAdapterClient["on"]>[1] = (_guild: unknown, data: any) => {
    // An outage makes the guild unavailable and Discord brings it back, so the connection stays.
    if (data.unavailable) return;
    connections.get(data.id)?.destroy();
    connections.delete(data.id);
  };

  client.on("raw" as never, onRaw as never);
  client.on("voiceServerUpdate" as never, onVoiceServerUpdate as never);
  client.on("guildDelete" as never, onGuildDelete as never);

  function dispose(): void {
    client.off("raw" as never, onRaw as never);
    client.off("voiceServerUpdate" as never, onVoiceServerUpdate as never);
    client.off("guildDelete" as never, onGuildDelete as never);

    // `destroy` makes the connection call back `destroy` of its adapter, which edits the map.
    for (const methods of Array.from(connections.values())) methods.destroy();
    connections.clear();
  }

  client.addDestroyHook(dispose);

  return {
    dispose,
    adapterCreator(guildId) {
      return (methods) => {
        connections.set(guildId, methods);

        function send(shards: ShardLayout, payload: unknown): boolean {
          const shardId = shardIdOf(guildId, shards.count);
          if (!shards.ids.has(shardId)) {
            client.logger.warn(
              `[Voice] Guild ${guildId} lives on shard ${shardId}, which this process does not own.`,
            );
            return false;
          }

          Promise.resolve(client.gateway.send(shardId, payload as never)).catch(
            (error: unknown) => {
              client.logger.error(`[Voice] Sending a payload to shard ${shardId} failed:`, error);
            },
          );
          return true;
        }

        return {
          sendPayload(payload) {
            if (layout) return send(layout, payload);

            // The shard layout is not known yet: send once it is, and disconnect if the payload cannot be sent.
            resolveLayout()
              .then((shards) => {
                if (!send(shards, payload)) methods.destroy();
              })
              .catch((error: unknown) => {
                client.logger.error("[Voice] Resolving the shards failed:", error);
                methods.destroy();
              });
            return true;
          },
          destroy() {
            // A newer connection of the guild may have replaced this one.
            if (connections.get(guildId) === methods) connections.delete(guildId);
          },
        };
      };
    },
  };
}
