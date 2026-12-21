---
"@wolfstar/plugin-gateway": minor
---

Add discord.js's channel permission getters. Guild channels get `viewable`, `manageable`, `deletable`, `overwritesFor()`, `memberPermissions()` and `rolePermissions()`. Voice and stage channels get `joinable`, and voice channels get `speakable`. Threads get `viewable`, `manageable`, `editable`, `joinable`, `sendable` and `unarchivable`. Every channel gets `isSendable()`. The getters read the cache like `permissionsFor`: synchronous with a synchronous cache, a promise with an asynchronous store.
