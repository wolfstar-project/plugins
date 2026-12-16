import { LogLevel, type ClientOptions, type ILogger } from "@wolfstar/http-framework";
import { describe, expect, test } from "vitest";
import { Logger } from "../src/lib/Logger";
import { installLogger } from "../src/hooks";

function run(options: Partial<ClientOptions>): ClientOptions {
  const resolved = options as ClientOptions;

  installLogger(resolved);

  return resolved;
}

describe("installLogger", () => {
  test("GIVEN no logger options THEN a Logger is installed", () => {
    const options = run({});

    expect(options.logger?.instance).toBeInstanceOf(Logger);
  });

  test("GIVEN a level THEN the installed logger honours it", () => {
    const options = run({ logger: { level: LogLevel.Debug } });

    const logger = options.logger!.instance as Logger;

    expect(logger.level).toBe(LogLevel.Debug);
  });

  test("GIVEN an explicit instance THEN it is left untouched", () => {
    const instance = { has: () => true } as unknown as ILogger;
    const options = run({ logger: { instance } });

    expect(options.logger?.instance).toBe(instance);
  });

  test("GIVEN transports THEN they are passed to the logger", () => {
    const transport = { log: () => undefined };
    const options = run({ logger: { transports: [transport] } });

    const logger = options.logger!.instance as Logger;

    expect(logger.transports).toEqual([transport]);
  });
});
