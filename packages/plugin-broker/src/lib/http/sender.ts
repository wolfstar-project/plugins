import type { Broker, BrokerPublishOptions } from "../broker.js";
import { httpHeaders, signDelivery } from "./signature.js";

export interface HttpBrokerBackoff {
  /**
   * The delay before the first retry, in milliseconds. It doubles on every retry.
   *
   * @default 500
   */
  initial?: number;
  /**
   * The longest delay between two attempts, in milliseconds. A `Retry-After` header is capped to it too.
   *
   * @default 30_000
   */
  max?: number;
}

export interface CreateHttpBrokerOptions {
  /**
   * The URL of the receiver.
   */
  url: string | URL;
  /**
   * The secret shared with the receiver, used to sign every delivery.
   */
  secret: string;
  /**
   * The `fetch` implementation to use.
   *
   * @default globalThis.fetch
   */
  fetch?: typeof fetch;
  /**
   * How long one attempt may take, in milliseconds.
   *
   * @default 10_000
   */
  timeout?: number;
  /**
   * How many times a failed delivery is retried, after the first attempt.
   *
   * @default 5
   */
  retries?: number;
  /**
   * The delay between attempts.
   */
  backoff?: HttpBrokerBackoff;
  /**
   * How many deliveries run at the same time. `1` keeps the order of the dispatches, but a delivery waiting for a
   * retry holds up the ones behind it. A higher value trades the order for throughput.
   *
   * @default 1
   */
  concurrency?: number;
  /**
   * How many deliveries may wait for a free slot. A {@link Broker.publish} past this rejects.
   *
   * @default 1000
   */
  maxQueue?: number;
}

/**
 * Why {@link Broker.publish} of an HTTP broker rejected.
 */
export type HttpBrokerFailure =
  | { readonly reason: "queue-full" }
  | { readonly reason: "rejected"; readonly status: number }
  | { readonly reason: "exhausted"; readonly attempts: number; readonly cause: string };

/**
 * The error an HTTP broker rejects with. Narrow it with {@link isHttpBrokerError}.
 */
export type HttpBrokerError = Error & { readonly failure: HttpBrokerFailure };

function httpBrokerError(failure: HttpBrokerFailure, message: string): HttpBrokerError {
  return Object.assign(new Error(message), { name: "HttpBrokerError", failure });
}

export function isHttpBrokerError(error: unknown): error is HttpBrokerError {
  return error instanceof Error && error.name === "HttpBrokerError" && "failure" in error;
}

type Attempt =
  | { readonly kind: "Delivered" }
  | { readonly kind: "Rejected"; readonly status: number }
  | { readonly kind: "Retry"; readonly cause: string; readonly retryAfter?: number };

function isRetryable(status: number): boolean {
  return status === 408 || status === 409 || status === 425 || status === 429 || status >= 500;
}

/** Reads `Retry-After` as a number of seconds, and returns milliseconds. HTTP dates are ignored. */
function parseRetryAfter(value: string | null): number | undefined {
  if (value === null || !/^\d+$/.test(value)) return undefined;
  return Number(value) * 1000;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Creates a {@link Broker} that delivers events to an HTTP receiver ({@link createHttpReceiver}) instead of a Redis
 * stream, so a bot without a shared Redis can receive the dispatches of a `GatewayClient`.
 *
 * @remarks
 * Every event gets an ID once, which {@link Broker.publish} resolves to and every retry sends again
 * (`X-Wolfstar-Event-Id`), so the receiver can drop duplicates. Each attempt is signed anew. A network error, a
 * timeout, a 408, 409, 425, 429 or 5xx response is retried with exponential backoff, up to `retries` times; any other
 * response is final. `publish` resolves once the receiver answered 2xx, and rejects with an {@link HttpBrokerError}
 * otherwise.
 *
 * @param options The options for the broker.
 */
export function createHttpBroker(options: CreateHttpBrokerOptions): Broker {
  const {
    secret,
    timeout = 10_000,
    retries = 5,
    concurrency = 1,
    maxQueue = 1000,
    backoff: { initial = 500, max = 30_000 } = {},
  } = options;
  const url = String(options.url);
  const send = options.fetch ?? globalThis.fetch;

  const queue: (() => void)[] = [];
  let running = 0;

  function next(): void {
    while (running < concurrency && queue.length > 0) {
      running++;
      queue.shift()!();
    }
  }

  async function attempt(id: string, body: string, number: number): Promise<Attempt> {
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = await signDelivery(secret, timestamp, id, body);
    let response: Response;
    try {
      response = await send(url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          [httpHeaders.signature]: signature,
          [httpHeaders.timestamp]: timestamp,
          [httpHeaders.eventId]: id,
          [httpHeaders.attempt]: String(number),
        },
        body,
        signal: AbortSignal.timeout(timeout),
      });
    } catch (error) {
      return { kind: "Retry", cause: error instanceof Error ? error.message : String(error) };
    }
    // The body is not read: release the connection.
    await response.body?.cancel().catch(() => undefined);

    if (response.ok) return { kind: "Delivered" };
    if (!isRetryable(response.status)) return { kind: "Rejected", status: response.status };
    const retryAfter = parseRetryAfter(response.headers.get("retry-after"));
    return {
      kind: "Retry",
      cause: `HTTP ${response.status}`,
      ...(retryAfter === undefined ? {} : { retryAfter }),
    };
  }

  async function deliver(id: string, body: string): Promise<void> {
    const attempts = retries + 1;
    for (let number = 1; ; number++) {
      const result = await attempt(id, body, number);
      if (result.kind === "Delivered") return;
      if (result.kind === "Rejected") {
        throw httpBrokerError(
          { reason: "rejected", status: result.status },
          `The receiver rejected event ${id} with HTTP ${result.status}`,
        );
      }
      if (number >= attempts) {
        throw httpBrokerError(
          { reason: "exhausted", attempts: number, cause: result.cause },
          `Event ${id} was not delivered after ${number} attempts: ${result.cause}`,
        );
      }

      const exponential = Math.min(max, initial * 2 ** (number - 1));
      const jittered = exponential / 2 + (Math.random() * exponential) / 2;
      await sleep(Math.min(max, result.retryAfter ?? jittered));
    }
  }

  return {
    publish(event: string, payload: unknown, publishOptions?: BrokerPublishOptions) {
      if (queue.length >= maxQueue) {
        return Promise.reject(
          httpBrokerError({ reason: "queue-full" }, `The HTTP broker queue is full (${maxQueue})`),
        );
      }

      const id = crypto.randomUUID();
      const body = JSON.stringify({
        id,
        event,
        payload,
        ...(publishOptions?.state === undefined ? {} : { state: publishOptions.state }),
        ...(publishOptions?.shard === undefined ? {} : { shard: publishOptions.shard }),
        ...(publishOptions?.sequence === undefined ? {} : { sequence: publishOptions.sequence }),
      });

      return new Promise<string>((resolve, reject) => {
        queue.push(() => {
          deliver(id, body)
            .then(() => resolve(id), reject)
            .finally(() => {
              running--;
              next();
            });
        });
        next();
      });
    },
  };
}
