# @wolfstar/plugin-voice

## 0.1.0

### Minor Changes

- [#342](https://github.com/wolfstar-project/plugins/pull/342) [`a34f04a`](https://github.com/wolfstar-project/plugins/commit/a34f04a77175ce273aaefb7fb36441cfd3ea62a5) - Add `@wolfstar/plugin-voice`: `createVoiceAdapter(client)` returns the `DiscordGatewayAdapterCreator` of a guild for `@discordjs/voice`, relaying the voice events of a `GatewayClient` and sending voice state updates to the shard that owns the guild.
