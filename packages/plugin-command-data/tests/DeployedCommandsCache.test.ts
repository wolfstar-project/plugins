import { describe, expect, test, vi } from "vitest";
import { DeployedCommandsCache } from "../src/lib/DeployedCommandsCache.js";
import { toRestFailure } from "../src/lib/errors.js";

const commands = [{ id: "1" }] as never;

describe("DeployedCommandsCache", () => {
  test("GIVEN the ttl elapsed THEN the next read goes to Discord again", async () => {
    let now = 1_000;
    const fetch = vi.fn(async () => commands);
    const cache = new DeployedCommandsCache(100, fetch, () => now);

    expect(await cache.get()).toEqual({ commands, fetchedAt: 1_000 });
    now = 1_099;
    expect((await cache.get()).fetchedAt).toBe(1_000);
    now = 1_100;
    expect((await cache.get()).fetchedAt).toBe(1_100);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test("GIVEN a failed read THEN it is not cached and not shared with later reads", async () => {
    const fetch = vi
      .fn<() => Promise<never>>()
      .mockRejectedValueOnce(new Error("boom"))
      .mockResolvedValue(commands);
    const cache = new DeployedCommandsCache(60_000, fetch);

    await expect(cache.get()).rejects.toThrow("boom");
    await expect(cache.get()).resolves.toMatchObject({ commands });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  test("GIVEN a read that throws synchronously THEN the next read is not stuck on it", async () => {
    const fetch = vi
      .fn<() => Promise<never>>()
      .mockImplementationOnce(() => {
        throw new Error("sync");
      })
      .mockResolvedValue(commands);
    const cache = new DeployedCommandsCache(0, fetch);

    await expect(cache.get()).rejects.toThrow("sync");
    await expect(cache.get()).resolves.toMatchObject({ commands });
  });
});

describe("toRestFailure", () => {
  test("GIVEN anything that is not a rate limit THEN it is a 502 with a fixed message", () => {
    for (const error of [new Error("secret"), "secret", null, { status: 500 }]) {
      expect(toRestFailure(error)).toEqual({
        status: 502,
        message: "Failed to read the deployed commands from Discord",
      });
    }
  });

  test("GIVEN a rate limit THEN the wait is rounded up to whole seconds, at least one", () => {
    expect(
      toRestFailure({ name: "RateLimitError[/applications/:id/commands]", retryAfter: 1200 }),
    ).toMatchObject({
      status: 429,
      retryAfter: 2,
    });
    expect(toRestFailure({ status: 429, rawError: { retry_after: 4.1 } })).toMatchObject({
      retryAfter: 5,
    });
    expect(toRestFailure({ status: 429 })).toMatchObject({ retryAfter: 1 });
  });
});
