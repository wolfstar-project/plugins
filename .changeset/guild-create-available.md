---
"@wolfstar/plugin-cache": patch
---

Write a guild from `GUILD_CREATE` as available when Discord omits `unavailable`. A cache that merges its entries kept the flag that `READY` set, so `guild.available` stayed `false`.
