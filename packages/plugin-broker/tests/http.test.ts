import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { createInMemoryCache } from "@wolfstar/plugin-cache";
import { GatewayClient } from "@wolfstar/plugin-gateway";
import { afterEach, describe, expect, test, vi } from "vitest";
import { forwardGatewayDispatches, replayGatewayDispatches } from "../src/index.js";
import { createHttpBroker, createHttpReceiver, isHttpBrokerError } from "../src/http.js";

const secret = "s3cret";
const url = "https://worker.test/events";
const fast = { initial: 1, max: 5 };

const author = {
  id: "600000000000000600",
  username: "wolf",
  discriminator: "0",
  global_name: "Wolf",
  avatar: null,
};

function message(extra: object = {}) {
  return {
    id: "1200000000000000000",
    channel_id: "200000000000000020",
    guild_id: "100000000000000010",
    author,
    content: "hello",
    timestamp: "2026-01-01T00:00:00.000Z",
    edited_timestamp: null,
    tts: false,
    mention_everyone: false,
    mentions: [],
    mention_roles: [],
    attachments: [],
    embeds: [],
    pinned: false,
    type: 0,
    ...extra,
  };
}

function clients() {
  const options = {
    discordPublicKey: "0".repeat(64),
    discordToken: "test-token",
    clientId: "266624760782258186",
    intents: 0,
  };
  return {
    producer: new GatewayClient({ ...options, cache: createInMemoryCache() }),
    // The receiver has no cache shared with the producer.
    worker: new GatewayClient({ ...options, cache: createInMemoryCache() }),
  };
}

async function feed(client: GatewayClient, t: string, d: unknown) {
  client.gateway.emit("dispatch" as never, { op: 0, s: 1, t, d } as never, 0 as never);
  await client.idle();
}

/** A `fetch` that hands the request to a handler, as a runtime would. */
function viaHandler(handle: (request: Request) => Promise<Response>): typeof fetch {
  return (input, init) => handle(new Request(input, init));
}

async function signed(
  body: string,
  overrides: { secret?: string; timestamp?: string; id?: string } = {},
) {
  const { signDelivery } = await import("../src/lib/http/signature.js");
  const id = overrides.id ?? "evt-1";
  const timestamp = overrides.timestamp ?? String(Math.floor(Date.now() / 1000));
  return new Request(url, {
    method: "POST",
    body,
    headers: {
      "x-wolfstar-event-id": id,
      "x-wolfstar-timestamp": timestamp,
      "x-wolfstar-signature": await signDelivery(overrides.secret ?? secret, timestamp, id, body),
    },
  });
}

describe("HTTP transport", () => {
  describe("from a gateway producer to a worker client", () => {
    test("GIVEN a signed dispatch THEN the worker's listener gets the producer's arguments, old included", async () => {
      const { producer, worker } = clients();
      const receiver = createHttpReceiver({ secret });
      forwardGatewayDispatches(
        producer,
        createHttpBroker({ url, secret, fetch: viaHandler(receiver.handle) }),
      );
      replayGatewayDispatches(receiver, worker);

      const received: unknown[][] = [];
      worker.on("messageUpdate", (...args) => void received.push(args));
      const dispatchedOnWorker = vi.fn();
      worker.on("dispatch", dispatchedOnWorker);

      await feed(producer, "MESSAGE_CREATE", message());
      await feed(producer, "MESSAGE_UPDATE", message({ content: "edited" }));

      await vi.waitFor(() => expect(received).toHaveLength(1));
      const [previous, current] = received[0] as [{ content: string }, { content: string }];
      expect(previous.content).toBe("hello");
      expect(current.content).toBe("edited");
      expect(dispatchedOnWorker).not.toHaveBeenCalled();
    });

    test("GIVEN a real HTTP server THEN the dispatch crosses the network", async () => {
      const { producer, worker } = clients();
      const receiver = createHttpReceiver({ secret });
      const server: Server = createServer((req, res) => {
        const chunks: Buffer[] = [];
        req.on("data", (chunk: Buffer) => chunks.push(chunk));
        req.on("end", () => {
          const request = new Request(`http://localhost${req.url}`, {
            method: req.method!,
            headers: req.headers as Record<string, string>,
            body: Buffer.concat(chunks),
          });
          void receiver.handle(request).then((response) => {
            res.writeHead(response.status).end();
          });
        });
      });
      await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
      try {
        const { port } = server.address() as AddressInfo;
        forwardGatewayDispatches(
          producer,
          createHttpBroker({ url: `http://127.0.0.1:${port}/`, secret }),
        );
        replayGatewayDispatches(receiver, worker);
        const created = vi.fn();
        worker.on("messageCreate", created);

        await feed(producer, "MESSAGE_CREATE", message());

        await vi.waitFor(() => expect(created).toHaveBeenCalledOnce());
      } finally {
        await new Promise((resolve) => server.close(resolve));
      }
    });
  });

  describe("createHttpReceiver", () => {
    const body = JSON.stringify({ id: "evt-1", event: "PING", payload: { a: 1 } });

    function setup(options: object = {}) {
      const receiver = createHttpReceiver({ secret, onError: () => {}, ...options });
      const listener = vi.fn();
      receiver.on("PING", listener);
      return { receiver, listener };
    }

    test("GIVEN a valid delivery THEN listeners get the payload and the message and it answers 204", async () => {
      const { receiver, listener } = setup();
      const response = await receiver.handle(await signed(body));

      expect(response.status).toBe(204);
      expect(listener).toHaveBeenCalledExactlyOnceWith({ a: 1 }, { id: "evt-1", event: "PING" });
    });

    test.each([
      ["a wrong secret", { secret: "other" }, 401],
      ["a stale timestamp", { timestamp: String(Math.floor(Date.now() / 1000) - 3600) }, 401],
      ["a future timestamp", { timestamp: String(Math.floor(Date.now() / 1000) + 3600) }, 401],
      ["a timestamp that is not a number", { timestamp: "soon" }, 401],
    ])("GIVEN %s THEN it answers %i and no listener runs", async (_name, overrides, status) => {
      const { receiver, listener } = setup();
      const response = await receiver.handle(await signed(body, overrides as never));

      expect(response.status).toBe(status);
      expect(listener).not.toHaveBeenCalled();
    });

    test("GIVEN a body changed after signing THEN it answers 401", async () => {
      const { receiver, listener } = setup();
      const request = await signed(body);
      const tampered = new Request(url, {
        method: "POST",
        headers: request.headers,
        body: body.replace('"a":1', '"a":2'),
      });

      expect((await receiver.handle(tampered)).status).toBe(401);
      expect(listener).not.toHaveBeenCalled();
    });

    test("GIVEN a missing signature or a malformed one THEN it answers 401", async () => {
      const { receiver, listener } = setup();
      const request = await signed(body);
      const headers = new Headers(request.headers);

      headers.delete("x-wolfstar-signature");
      expect(
        (await receiver.handle(new Request(url, { method: "POST", headers, body }))).status,
      ).toBe(401);
      headers.set("x-wolfstar-signature", "zz");
      expect(
        (await receiver.handle(new Request(url, { method: "POST", headers, body }))).status,
      ).toBe(401);
      expect(listener).not.toHaveBeenCalled();
    });

    test("GIVEN another method THEN it answers 405", async () => {
      const { receiver } = setup();
      const response = await receiver.handle(new Request(url, { method: "GET" }));

      expect(response.status).toBe(405);
      expect(response.headers.get("allow")).toBe("POST");
    });

    test("GIVEN a body over the limit THEN it answers 413 and no listener runs", async () => {
      const { receiver, listener } = setup({ maxBodySize: 10 });

      expect((await receiver.handle(await signed(body))).status).toBe(413);
      expect(listener).not.toHaveBeenCalled();
    });

    test.each([
      ["not JSON", "nope"],
      ["an id that differs from the header", JSON.stringify({ id: "other", event: "PING" })],
      ["no event", JSON.stringify({ id: "evt-1" })],
      [
        "a shard that is not an integer",
        JSON.stringify({ id: "evt-1", event: "PING", shard: "1" }),
      ],
    ])("GIVEN a signed body that is %s THEN it answers 400", async (_name, signedBody) => {
      const { receiver, listener } = setup();

      expect((await receiver.handle(await signed(signedBody))).status).toBe(400);
      expect(listener).not.toHaveBeenCalled();
    });

    test("GIVEN a throwing listener THEN it answers 500 and a redelivery runs again", async () => {
      const onError = vi.fn();
      const { receiver, listener } = setup({ onError });
      listener.mockRejectedValueOnce(new Error("boom"));

      expect((await receiver.handle(await signed(body))).status).toBe(500);
      expect(onError).toHaveBeenCalledOnce();
      expect((await receiver.handle(await signed(body))).status).toBe(204);
      expect(listener).toHaveBeenCalledTimes(2);
    });

    test("GIVEN dedupe THEN a delivered event ID does not run again, a failed one does", async () => {
      const { receiver, listener } = setup({ dedupe: true });
      listener.mockRejectedValueOnce(new Error("boom"));

      expect((await receiver.handle(await signed(body))).status).toBe(500);
      expect((await receiver.handle(await signed(body))).status).toBe(204);
      expect((await receiver.handle(await signed(body))).status).toBe(204);
      expect(listener).toHaveBeenCalledTimes(2);
    });

    test("GIVEN concurrent deliveries THEN each waits for its own listeners only", async () => {
      const receiver = createHttpReceiver({ secret, onError: () => {} });
      let release!: () => void;
      receiver.on("SLOW", () => new Promise<void>((resolve) => (release = resolve)));
      receiver.on("FAIL", () => {
        throw new Error("boom");
      });
      const request = (event: string, id: string) =>
        signed(JSON.stringify({ id, event, payload: null }), { id });

      const slow = receiver.handle(await request("SLOW", "a"));
      const failed = await receiver.handle(await request("FAIL", "b"));
      expect(failed.status).toBe(500);

      release();
      expect((await slow).status).toBe(204);
    });
  });

  describe("createHttpBroker", () => {
    function broker(fetch: typeof globalThis.fetch, options: object = {}) {
      return createHttpBroker({ url, secret, fetch, backoff: fast, ...options });
    }
    const status = (code: number, init?: ResponseInit) =>
      new Response(null, { status: code, ...init });

    test("GIVEN a 503 then a 200 THEN the retry reuses the event ID and counts the attempt", async () => {
      const fetchMock = vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(status(503))
        .mockResolvedValueOnce(status(200));

      const id = await broker(fetchMock).publish("PING", { a: 1 });

      expect(fetchMock).toHaveBeenCalledTimes(2);
      const headers = fetchMock.mock.calls.map(([, init]) => new Headers(init?.headers));
      expect(headers.map((h) => h.get("x-wolfstar-event-id"))).toEqual([id, id]);
      expect(headers.map((h) => h.get("x-wolfstar-attempt"))).toEqual(["1", "2"]);
      expect(JSON.parse(fetchMock.mock.calls[1]![1]!.body as string)).toEqual({
        id,
        event: "PING",
        payload: { a: 1 },
      });
    });

    test("GIVEN a 400 THEN it is not retried and publish rejects", async () => {
      const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(status(400));

      const error = await broker(fetchMock)
        .publish("PING", {})
        .catch((e: unknown) => e);

      expect(fetchMock).toHaveBeenCalledOnce();
      expect(isHttpBrokerError(error) && error.failure).toEqual({
        reason: "rejected",
        status: 400,
      });
    });

    test("GIVEN a receiver that keeps failing THEN attempts stop at retries + 1", async () => {
      const fetchMock = vi.fn<typeof fetch>().mockImplementation(async () => status(500));

      const error = await broker(fetchMock, { retries: 2 })
        .publish("PING", {})
        .catch((e: unknown) => e);

      expect(fetchMock).toHaveBeenCalledTimes(3);
      expect(isHttpBrokerError(error) && error.failure).toMatchObject({
        reason: "exhausted",
        attempts: 3,
      });
    });

    test("GIVEN a network error THEN it is retried", async () => {
      const fetchMock = vi
        .fn<typeof fetch>()
        .mockRejectedValueOnce(new TypeError("fetch failed"))
        .mockResolvedValueOnce(status(204));

      await broker(fetchMock).publish("PING", {});

      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    test("GIVEN a hung receiver THEN the attempt times out and is retried", async () => {
      const fetchMock = vi
        .fn<typeof fetch>()
        .mockImplementationOnce(
          (_input, init) =>
            new Promise((_resolve, reject) =>
              init!.signal!.addEventListener("abort", () => reject(init!.signal!.reason)),
            ),
        )
        .mockResolvedValueOnce(status(204));

      await broker(fetchMock, { timeout: 10 }).publish("PING", {});

      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    test("GIVEN a Retry-After THEN the next attempt waits for it, capped by backoff.max", async () => {
      const fetchMock = vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(status(429, { headers: { "retry-after": "60" } }))
        .mockResolvedValueOnce(status(204));
      const started = Date.now();

      await broker(fetchMock, { backoff: { initial: 1, max: 40 } }).publish("PING", {});

      expect(Date.now() - started).toBeGreaterThanOrEqual(35);
      expect(Date.now() - started).toBeLessThan(1000);
    });

    test("GIVEN more events than the queue holds THEN publish rejects and forwarding reports it", async () => {
      const fetchMock = vi.fn<typeof fetch>().mockImplementation(() => new Promise(() => {}));
      const http = broker(fetchMock, { maxQueue: 1 });

      void http.publish("A", {}); // running
      void http.publish("B", {}); // queued
      const error = await http.publish("C", {}).catch((e: unknown) => e);

      expect(isHttpBrokerError(error) && error.failure).toEqual({ reason: "queue-full" });
    });

    test("GIVEN concurrency 1 THEN deliveries run one at a time, in order", async () => {
      const order: string[] = [];
      let active = 0;
      let peak = 0;
      const fetchMock = vi.fn<typeof fetch>().mockImplementation(async (_input, init) => {
        peak = Math.max(peak, ++active);
        order.push(JSON.parse(init!.body as string).event);
        await new Promise((resolve) => setTimeout(resolve, 5));
        active--;
        return status(204);
      });
      const http = broker(fetchMock);

      await Promise.all(["A", "B", "C"].map((event) => http.publish(event, {})));

      expect(order).toEqual(["A", "B", "C"]);
      expect(peak).toBe(1);
    });

    test("GIVEN each attempt THEN it carries a fresh signature the receiver accepts", async () => {
      const receiver = createHttpReceiver({ secret });
      const listener = vi.fn();
      receiver.on("PING", listener);
      const handled = vi.fn(viaHandler(receiver.handle));
      const fetchMock = vi
        .fn<typeof fetch>()
        .mockResolvedValueOnce(status(503))
        .mockImplementation(handled);

      await broker(fetchMock).publish("PING", { a: 1 }, { shard: 2, sequence: 7, state: { s: 1 } });

      expect(listener).toHaveBeenCalledExactlyOnceWith(
        { a: 1 },
        expect.objectContaining({ event: "PING", shard: 2, sequence: 7, state: { s: 1 } }),
      );
    });
  });
});

afterEach(() => vi.restoreAllMocks());
