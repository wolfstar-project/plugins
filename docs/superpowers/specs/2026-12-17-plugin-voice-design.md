# plugin-voice design

Issue: wolfstar-project/plugins#311.

## Decisions

- **New package**, not a `plugin-gateway` subpath: `@discordjs/voice` stays an optional install, and the package versions on its own.
- **Functional API**: `createVoiceAdapter(client)` returns `{ adapterCreator(guildId), dispose() }`. No class.
- **Raw payloads**: `VOICE_STATE_UPDATE` comes from the `raw` event, because `@discordjs/voice` wants the raw gateway shape, not a `VoiceState` structure. Only the state of the bot (`client.application.id`) is relayed. `voiceServerUpdate` already carries raw data.
- **Shard**: `(guildId >> 22) % shardCount`, with the count and the owned ids from `client.gateway`, resolved once and cached. Until then `sendPayload` returns `true` and sends after resolving; a payload that cannot be sent destroys the connection.
- **Sharding (v1)**: only the process that owns the shard works. A guild on another process's shard makes `sendPayload` return `false`. A cross-process relay through `plugin-sharder` is a follow-up.
- **Cleanup**: `guildDelete` (not outages, `unavailable: true`), a connection `destroy()`, and `GatewayClient#destroy` (through `addDestroyHook`).
- **Departure from the plan**: no `./register` entrypoint, which `AGENTS.md` bans.
