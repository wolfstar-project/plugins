import { container } from "@wolfstar/http-framework";
import { GatewayClient } from "@wolfstar/plugin-gateway";
import { describe, expect, test } from "vitest";
import voicePlugin from "../src/plugin";

describe("voicePlugin", () => {
  test("GIVEN a GatewayClient THEN container.voice builds adapter creators", () => {
    const client = new GatewayClient({
      discordPublicKey: "0".repeat(64),
      discordToken: "test-token",
      clientId: "266624760782258186",
      intents: 0,
      cache: null,
      plugins: [voicePlugin()],
    });

    expect(client.listenerCount("raw")).toBe(1);
    expect(container.voice.adapterCreator("1")).toBeTypeOf("function");
  });
});
