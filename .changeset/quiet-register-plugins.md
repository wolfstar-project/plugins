---
"@wolfstar/plugin-api": patch
"@wolfstar/plugin-broker": patch
"@wolfstar/plugin-i18next": patch
"@wolfstar/plugin-logger": patch
"@wolfstar/plugin-subcommands-advanced": patch
---

Register the `./register` entrypoints as object plugins, so `@wolfstar/http-framework` 6.1.0 and later no longer warns with `HTTP_FRAMEWORK_LEGACY_PLUGIN`. Older versions keep using the hook registration methods.
