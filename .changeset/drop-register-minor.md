---
"@wolfstar/plugin-broker": minor
"@wolfstar/plugin-cache": minor
"@wolfstar/plugin-gateway": minor
"@wolfstar/plugin-linked-roles": minor
"@wolfstar/plugin-logger": minor
"@wolfstar/plugin-opentelemetry": minor
"@wolfstar/plugin-scheduled-tasks": minor
"@wolfstar/plugin-sharder": minor
---

Breaking, under 0.x: remove the `./register` entrypoint. Activate the plugin through its module in `modules` of `stars.config`, or through its `./plugin` factory where it has one.

Every `@wolfstar/http-framework` peer range is now `^6.1.0 || ^7.0.0`. Framework 3 and 5 are no longer supported.

If you build with the Stars CLI, list the module in `modules` or set `future.compatibilityVersion: 7`. Older compatibility versions import `<package>/register`, which no longer exists.
