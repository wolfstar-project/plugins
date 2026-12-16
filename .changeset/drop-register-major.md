---
"@wolfstar/plugin-api": major
"@wolfstar/plugin-i18next": major
"@wolfstar/plugin-subcommands-advanced": major
---

Remove the legacy `./register` entrypoint and its `Plugin` class. Activate the plugin through `./module` in `modules` of `stars.config`, or pass the `./plugin` factory to `plugins` or `Client.use`.

The `@wolfstar/http-framework` peer range is now `^6.1.0 || ^7.0.0`. Framework 3 and 5 are no longer supported.

If you build with the Stars CLI, list the module in `modules` or set `future.compatibilityVersion: 7`. Older compatibility versions import `<package>/register`, which no longer exists.
