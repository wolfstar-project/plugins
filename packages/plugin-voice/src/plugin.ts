import { container, definePlugin } from "@wolfstar/http-framework";
import { createVoiceAdapter, type VoiceAdapter, type VoiceAdapterClient } from "./adapter.js";

declare module "@sapphire/pieces" {
  interface Container {
    /**
     * The voice adapter of the `GatewayClient`, set by `@wolfstar/plugin-voice`.
     */
    voice: VoiceAdapter;
  }
}

/**
 * The voice plugin factory: sets `container.voice`, the {@link VoiceAdapter} of the `GatewayClient`.
 *
 * @remarks
 * The plugin needs a `GatewayClient` of `@wolfstar/plugin-gateway`: on a client that does not connect to the gateway
 * it throws on start.
 *
 * @example
 * ```ts
 * import voicePlugin from '@wolfstar/plugin-voice/plugin';
 *
 * const client = new GatewayClient({ plugins: [voicePlugin()] });
 * // later: joinVoiceChannel({ ..., adapterCreator: container.voice.adapterCreator(guildId) })
 * ```
 */
const voicePlugin = definePlugin(() => ({
  name: "@wolfstar/plugin-voice",
  postInitialization(client) {
    // This hook runs inside the base `Client` constructor, before the fields of `GatewayClient` (`gateway`,
    // `application`) exist: the adapter only reads them once an event or a payload arrives. `addDestroyHook` is a
    // method, so it exists.
    if (typeof (client as unknown as Partial<VoiceAdapterClient>).addDestroyHook !== "function") {
      throw new TypeError(
        "@wolfstar/plugin-voice needs a GatewayClient of @wolfstar/plugin-gateway.",
      );
    }

    container.voice = createVoiceAdapter(client as unknown as VoiceAdapterClient);
  },
}));

export default voicePlugin;
