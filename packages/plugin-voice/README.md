<div align="center">

<h1>@wolfstar/plugin-voice</h1>

**`@discordjs/voice` adapter for the `@wolfstar/plugin-gateway` `GatewayClient`.**

</div>

## Description

`@wolfstar/plugin-gateway` receives voice states and voice servers, but nothing connects them to
`@discordjs/voice`. This package builds the `DiscordGatewayAdapterCreator` that does:

- It relays the `VOICE_STATE_UPDATE` of the bot and the `VOICE_SERVER_UPDATE` of a guild to its voice connection.
- It sends the voice state updates of the connection to the shard that owns the guild.
- It destroys the connection of a guild the bot leaves, and every connection when the client is destroyed.

Audio players, encryption and Opus setup stay with `@discordjs/voice`. HTTP-only Workers have no
gateway, so they are out of scope.

## Build tools

`tsdown` ✅, `vite` ✅, Nitro (`vite-nitro`, `node-server` preset) ✅. Nitro needs `@wolfstar/http-framework` 7.3 or later.

Under Nitro the plugin builds and starts, but a voice connection is not verified yet.

## Installation

```sh
pnpm add @wolfstar/plugin-voice @discordjs/voice @wolfstar/plugin-gateway
```

## Usage

```ts
import { joinVoiceChannel } from "@discordjs/voice";
import { GatewayClient } from "@wolfstar/plugin-gateway";
import { createVoiceAdapter } from "@wolfstar/plugin-voice";

const client = new GatewayClient({/* ... intents must include GuildVoiceStates */});
const voice = createVoiceAdapter(client);

// Join.
const connection = joinVoiceChannel({
  channelId,
  guildId,
  adapterCreator: voice.adapterCreator(guildId),
});

// Leave.
connection.destroy();
```

Or register the plugin, which sets `container.voice`:

```ts
import voicePlugin from "@wolfstar/plugin-voice/plugin";

const client = new GatewayClient({ plugins: [voicePlugin()] });
// joinVoiceChannel({ ..., adapterCreator: container.voice.adapterCreator(guildId) })
```

With Stars, list `@wolfstar/plugin-voice/module` in `modules`.

## Sharding

Voice events reach the process that owns the shard of the guild. Create the voice connection in
that process. If the shard runs in another process (`@wolfstar/plugin-sharder`), the adapter logs a
warning, `sendPayload` returns `false`, and `@discordjs/voice` disconnects.
