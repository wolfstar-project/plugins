# Broker HTTP transport

Issue: wolfstar-project/plugins#312.

## Goal

Forward Gateway dispatches to an HTTP-only bot without a shared Redis, reusing `forwardGatewayDispatches` and `replayGatewayDispatches`.

## Decisions

- **Home:** the `@wolfstar/plugin-broker/http` subpath, not a new package. Existing exports are untouched.
- **Runtime:** web APIs only (`fetch`, `Request`, `Response`, `crypto.subtle`). No `Buffer`, no `node:*`. The receiver can run in Workers.
- **Signature:** HMAC-SHA256 over `${timestamp}.${id}.${body}` with a shared secret. Ed25519 is not used: Web Crypto support is uneven.
- **Sender:** `createHttpBroker` implements `Broker`. The event ID is made once per `publish` and reused by every retry. Retries use exponential backoff with jitter on network errors, 408, 409, 425, 429 and 5xx.
- **Ordering:** `concurrency` defaults to `1`, which keeps dispatch order but lets a retry hold up later events.
- **Receiver:** `createHttpReceiver` returns `{ handle, on, off }`. `handle` is a fetch-style handler. It answers 2xx only after every listener resolved, 500 if one threw.
- **`replayGatewayDispatches`:** takes a structural `GatewayDispatchSourceLike`, so a receiver replaces a `BrokerConsumer`.
- **Mounting:** only the fetch-style handler. A `plugin-api` `Route` adapter is a follow-up.

## Differences from Redis Streams

|                 | Redis Streams                      | HTTP                                                                      |
| --------------- | ---------------------------------- | ------------------------------------------------------------------------- |
| Persistence     | Stream, until trimmed              | None: a delivery lost after the retries is gone                           |
| Consumer groups | Yes                                | No: one URL, load balancing is the platform's                             |
| Delivery        | At least once                      | At least once, bounded retries                                            |
| Ordering        | Per consumer                       | Kept only with `concurrency: 1` and no failures                           |
| Dead letters    | `deadLetterStream`                 | `onError` on the producer                                                 |
| Shared cache    | Workers share the producer's cache | None: relations resolve from the receiver's own cache. `old` still works. |

## Out of scope

Milestone 3 of the issue (a Cloudflare Durable Object owning a Gateway session) is a separate spike. Nothing here claims support for it.
