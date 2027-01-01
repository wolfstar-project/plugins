---
"@wolfstar/plugin-logger": patch
---

Keep the evlog interaction events from failing every command on Cloudflare Workers, which do not support `AsyncLocalStorage#enterWith`
