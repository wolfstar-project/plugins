import { defineModule } from "@wolfstar/kit";

/**
 * The options of the module: none yet. The `voice` key of `stars.config` is reserved for them.
 */
export type VoiceModuleOptions = Record<string, never>;

/**
 * The Stars module: listing `@wolfstar/plugin-voice/module` in `modules` in `stars.config` registers the voice
 * plugin, which sets `container.voice`.
 */
export default defineModule<VoiceModuleOptions>({
  meta: {
    name: "@wolfstar/plugin-voice",
    configKey: "voice",
    compatibility: { framework: ">=6.1.0" },
  },
  setup(options, ctx) {
    ctx.addPlugin({ from: "@wolfstar/plugin-voice/plugin", options });
  },
});

declare module "@wolfstar/schema" {
  interface StarsConfig {
    voice?: VoiceModuleOptions;
  }
}
