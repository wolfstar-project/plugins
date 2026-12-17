import { Client } from "@wolfstar/http-framework";
import type { ModuleContext } from "@wolfstar/kit";
import { describe, expect, test, vi } from "vitest";
import commandDataModule from "../src/module.js";
import { version } from "../src/index.js";

describe("module", () => {
  test("GIVEN the default export THEN it is a module for framework 6.4 and later", () => {
    expect(commandDataModule.meta).toEqual({
      name: "@wolfstar/plugin-command-data",
      configKey: "commandData",
      compatibility: { framework: ">=6.4.0" },
    });
  });

  test("GIVEN setup THEN it registers the runtime plugin with the options", async () => {
    const ctx = { addPlugin: vi.fn() };
    const options = { auth: "token", route: "/bot" };

    await commandDataModule.setup!(options, ctx as unknown as ModuleContext);

    expect(ctx.addPlugin).toHaveBeenCalledExactlyOnceWith({
      from: "@wolfstar/plugin-command-data/plugin",
      options,
    });
  });
});

describe("register", () => {
  test("GIVEN the register entrypoint THEN it registers no plugin hook", async () => {
    const before = Client.plugins.registry.size;

    await import("../src/register.js");

    expect(Client.plugins.registry.size).toBe(before);
  });
});

describe("version", () => {
  test("GIVEN the sources THEN the version is the placeholder the build replaces", () => {
    expect(version).toBe("[VI]{{inject}}[/VI]");
  });
});
