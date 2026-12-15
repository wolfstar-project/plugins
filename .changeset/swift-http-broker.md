---
"@wolfstar/plugin-broker": minor
---

Add the `@wolfstar/plugin-broker/http` entrypoint: `createHttpBroker` delivers events to a signed HTTP endpoint with bounded retries and stable event IDs, and `createHttpReceiver` verifies and handles them, so a bot without a shared Redis can replay the dispatches of a `GatewayClient`. `replayGatewayDispatches` now accepts any source with `on` and `off`, not only a `BrokerConsumer`.
