import type { BrokerMessage } from "../types.js";
import { httpHeaders, verifyDelivery } from "./signature.js";

type ReceiverListener = (...args: readonly unknown[]) => unknown;

export interface CreateHttpReceiverOptions {
  /**
   * The secret shared with the sender ({@link createHttpBroker}).
   */
  secret: string;
  /**
   * How far a delivery's timestamp may be from the receiver's clock, in seconds. It bounds how long a captured
   * delivery can be replayed.
   *
   * @default 300
   */
  tolerance?: number;
  /**
   * The largest body accepted, in bytes.
   *
   * @default 1_048_576
   */
  maxBodySize?: number;
  /**
   * Skips a delivery whose event ID was already handled, answering 2xx without running listeners again.
   *
   * @remarks
   * Best effort: the IDs live in this isolate's memory, so a restart, or another isolate, forgets them. Listeners
   * must be idempotent either way.
   *
   * @default false
   */
  dedupe?: boolean | { ttl?: number; maxSize?: number };
  /**
   * Called when a listener throws. The delivery is answered 500, so the sender retries it.
   *
   * @default console.error
   */
  onError?: (error: unknown, message: BrokerMessage) => void;
}

export interface HttpReceiver {
  /**
   * Handles one delivery. Mount it on a route, or as a Worker's `fetch`.
   */
  handle(request: Request): Promise<Response>;
  /**
   * Registers a listener for an event, called with its payload and its {@link BrokerMessage}. It has the shape
   * `replayGatewayDispatches` and `BrokerListener`-style code expect of a consumer.
   */
  on(event: string, listener: ReceiverListener): this;
  off(event: string, listener: ReceiverListener): this;
}

interface Delivery {
  readonly message: BrokerMessage;
  readonly payload: unknown;
}

type Parsed = { readonly kind: "Ok"; readonly delivery: Delivery } | { readonly kind: "Invalid" };

function isOptionalInteger(value: unknown): value is number | undefined {
  return value === undefined || (typeof value === "number" && Number.isInteger(value));
}

/** Parses a body once, at the boundary: past it, a {@link Delivery} is trusted. */
function parseDelivery(body: string, id: string): Parsed {
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return { kind: "Invalid" };
  }
  if (typeof json !== "object" || json === null) return { kind: "Invalid" };
  const record = json as Record<string, unknown>;
  if (record.id !== id || typeof record.event !== "string") return { kind: "Invalid" };
  if (!isOptionalInteger(record.shard) || !isOptionalInteger(record.sequence)) {
    return { kind: "Invalid" };
  }

  return {
    kind: "Ok",
    delivery: {
      payload: record.payload,
      message: {
        id,
        event: record.event,
        ...(record.state === undefined ? {} : { state: record.state }),
        ...(record.shard === undefined ? {} : { shard: record.shard }),
        ...(record.sequence === undefined ? {} : { sequence: record.sequence }),
      },
    },
  };
}

/** Reads a body as text, giving up as soon as it passes `limit` bytes. */
async function readBody(request: Request, limit: number): Promise<string | null> {
  const declared = request.headers.get("content-length");
  if (declared !== null && Number(declared) > limit) return null;
  if (request.body === null) return "";

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
}

const respond = (status: number, headers?: Record<string, string>) =>
  new Response(null, { status, headers });

/**
 * Creates the receiving end of {@link createHttpBroker}: a fetch-style handler that verifies each delivery and runs
 * the listeners registered with `on`, so `replayGatewayDispatches(receiver, workerClient)` works as it does with a
 * `BrokerConsumer`.
 *
 * @remarks
 * Uses web APIs only (`Request`, `Response`, `crypto.subtle`), so it runs in Node and in Workers.
 *
 * A delivery is checked in this order: the method (405), the size (413), the headers, the timestamp and the signature
 * (401), then the body (400). Listeners only run for a verified delivery. The answer is 2xx once every listener
 * resolved, and 500 if one threw, so the sender delivers it again: listeners must be idempotent. Deliveries are
 * handled concurrently, and a retry can overtake a later event, so the order the sender saw is not kept.
 *
 * @param options The options for the receiver.
 */
export function createHttpReceiver(options: CreateHttpReceiverOptions): HttpReceiver {
  const {
    secret,
    tolerance = 300,
    maxBodySize = 1_048_576,
    onError = (error, message) =>
      console.error(`[Broker] A listener of ${message.event} (${message.id}) failed:`, error),
  } = options;
  const dedupe = options.dedupe === true ? {} : options.dedupe || null;
  const dedupeTtl = (dedupe?.ttl ?? 300) * 1000;
  const dedupeSize = dedupe?.maxSize ?? 10_000;

  const listeners = new Map<string, Set<ReceiverListener>>();
  const handled = new Map<string, number>();
  const inFlight = new Map<string, Promise<boolean>>();

  function wasHandled(id: string): boolean {
    const expires = handled.get(id);
    if (expires === undefined) return false;
    if (expires > Date.now()) return true;
    handled.delete(id);
    return false;
  }

  function remember(id: string): void {
    handled.set(id, Date.now() + dedupeTtl);
    // Map keeps insertion order: the first key is the oldest.
    while (handled.size > dedupeSize) handled.delete(handled.keys().next().value!);
  }

  /** Runs the listeners of a delivery. Each call has its own promises, as deliveries run concurrently. */
  async function run({ message, payload }: Delivery): Promise<boolean> {
    const targets = [...(listeners.get(message.event) ?? [])];
    const results = await Promise.allSettled(
      targets.map(async (listener) => listener(payload, message)),
    );
    let ok = true;
    for (const result of results) {
      if (result.status === "rejected") {
        ok = false;
        try {
          onError(result.reason, message);
        } catch {
          // Nothing is left to report it to.
        }
      }
    }
    return ok;
  }

  async function handle(request: Request): Promise<Response> {
    if (request.method !== "POST") return respond(405, { allow: "POST" });

    const body = await readBody(request, maxBodySize);
    if (body === null) return respond(413);

    const id = request.headers.get(httpHeaders.eventId);
    const timestamp = request.headers.get(httpHeaders.timestamp);
    const signature = request.headers.get(httpHeaders.signature);
    if (id === null || timestamp === null || signature === null) return respond(401);

    const seconds = Number(timestamp);
    if (!Number.isFinite(seconds) || Math.abs(Date.now() / 1000 - seconds) > tolerance) {
      return respond(401);
    }
    if (!(await verifyDelivery(secret, timestamp, id, body, signature))) return respond(401);

    const parsed = parseDelivery(body, id);
    if (parsed.kind === "Invalid") return respond(400);

    if (dedupe) {
      if (wasHandled(id)) return respond(204);
      // A retry that arrives while the first attempt still runs waits for it instead of running twice.
      const running = inFlight.get(id);
      if (running) return respond((await running) ? 204 : 500);
    }

    const result = run(parsed.delivery);
    if (dedupe) inFlight.set(id, result);
    let ok: boolean;
    try {
      ok = await result;
    } finally {
      inFlight.delete(id);
    }
    if (ok && dedupe) remember(id);
    return respond(ok ? 204 : 500);
  }

  const receiver: HttpReceiver = {
    handle,
    on(event, listener) {
      let set = listeners.get(event);
      if (!set) listeners.set(event, (set = new Set()));
      set.add(listener);
      return receiver;
    },
    off(event, listener) {
      listeners.get(event)?.delete(listener);
      return receiver;
    },
  };
  return receiver;
}
