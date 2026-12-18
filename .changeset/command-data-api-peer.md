---
"@wolfstar/plugin-command-data": patch
---

fix: accept `@wolfstar/plugin-api` 5 as the peer, not 4. The package builds and tests against `plugin-api` 5, and the `^4.0.0` range made an install with the current `plugin-api` fail on the peer.
