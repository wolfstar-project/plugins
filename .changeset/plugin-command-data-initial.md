---
"@wolfstar/plugin-command-data": minor
---

Add `@wolfstar/plugin-command-data`, an opt-in, read-only plugin that exposes the local registration payloads (`GET /commands`) and the deployed global commands (`GET /commands/deployed`) on the `@wolfstar/plugin-api` server. Authentication is required: a bearer token, a function, or an explicit `auth: false`.
