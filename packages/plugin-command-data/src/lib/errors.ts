/**
 * What to answer when reading the deployed commands from Discord failed.
 */
export interface RestFailure {
  /**
   * `429` when Discord is rate limiting the bot, `502` for every other failure.
   */
  status: 429 | 502;

  /**
   * A message safe to send to the client. It never carries the REST error's own message, which can include the
   * request URL and Discord's response body.
   */
  message: string;

  /**
   * For a `429`, the seconds to wait before trying again.
   */
  retryAfter?: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Maps an error thrown by the REST client onto the response of the deployed route.
 *
 * @remarks
 * The errors of `@discordjs/rest` are recognised by shape instead of `instanceof`, since the framework may resolve a
 * different copy of the package than this one: a `RateLimitError` (named `RateLimitError[<route>]`) carries `retryAfter` in milliseconds (it is thrown
 * when the client rejects instead of queueing on a rate limit), a `DiscordAPIError` or `HTTPError` carries the HTTP
 * `status`, and a 429 response body carries `retry_after` in seconds.
 */
export function toRestFailure(error: unknown): RestFailure {
  if (isRecord(error)) {
    if (
      typeof error.name === "string" &&
      error.name.startsWith("RateLimitError") &&
      typeof error.retryAfter === "number"
    ) {
      return rateLimited(error.retryAfter / 1000);
    }

    if (error.status === 429) {
      const raw = error.rawError;
      const seconds = isRecord(raw) && typeof raw.retry_after === "number" ? raw.retry_after : 1;
      return rateLimited(seconds);
    }
  }

  return { status: 502, message: "Failed to read the deployed commands from Discord" };
}

function rateLimited(seconds: number): RestFailure {
  return {
    status: 429,
    message: "Discord is rate limiting the bot, try again later",
    retryAfter: Math.max(1, Math.ceil(seconds)),
  };
}
