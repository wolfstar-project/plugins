# @wolfstar/plugin-gateway

## 0.19.0

### Minor Changes

- [#358](https://github.com/wolfstar-project/plugins/pull/358) [`ad68daf`](https://github.com/wolfstar-project/plugins/commit/ad68daf48865e5342786b099f301485e281e119a) - Add the collapsible, overflow menu, menu action item and color picker components, like discord.js: `CollapsibleComponent` with its `CollapsibleItem`s, `OverflowMenuComponent` with its `OverflowMenuGroup`s of `MenuActionItemComponent`s, and `ColorPickerComponent`. `createComponent` builds them, and `findComponentByCustomId` searches overflow menus and collapsible items. Add `ThumbnailComponent#size` and `Embed#audio`. Thanks [@wolfstarbot](https://github.com/wolfstarbot)!

- [#356](https://github.com/wolfstar-project/plugins/pull/356) [`49d7b5d`](https://github.com/wolfstar-project/plugins/commit/49d7b5db72c816184936e60819b4b3e4d57ba5c5) - Emit the discord.js events that were missing: `subscriptionCreate`, `subscriptionUpdate`, `subscriptionDelete`, `applicationCommandPermissionsUpdate`, `voiceChannelEffectSend` (with the new `VoiceChannelEffect` structure), `guildAvailable`, `guildUnavailable` and `debug`. Thanks [@wolfstarbot](https://github.com/wolfstarbot)!

- [#359](https://github.com/wolfstar-project/plugins/pull/359) [`739fda8`](https://github.com/wolfstar-project/plugins/commit/739fda8f6f70659a037c247c2b9469898ead2dd2) - Add discord.js's channel permission getters. Guild channels get `viewable`, `manageable`, `deletable`, `overwritesFor()`, `memberPermissions()` and `rolePermissions()`. Voice and stage channels get `joinable`, and voice channels get `speakable`. Threads get `viewable`, `manageable`, `editable`, `joinable`, `sendable` and `unarchivable`. Every channel gets `isSendable()`. The getters read the cache like `permissionsFor`: synchronous with a synchronous cache, a promise with an asynchronous store. Thanks [@wolfstarbot](https://github.com/wolfstarbot)!

- [#360](https://github.com/wolfstar-project/plugins/pull/360) [`cf107d4`](https://github.com/wolfstar-project/plugins/commit/cf107d4556734ee9691c331ae953190570d9e6e5) - Add discord.js's single members. `GatewayClient` gets `uptime`, `generateInvite()`, `fetchGuildPreview()` and `deleteWebhook()`. `Guild#vanityURLUses`, `GuildScheduledEvent#createInviteURL()` and `setImage()`, `GuildAuditLogsEntry#isAction()`, `Message#actor` and `groupActivityApplication`, `Webhook#isUserCreated()`, `DMChannel#recipientIds` and thread `archivedAt` are new. `messageReactionAdd` details carry `messageAuthorId`.

  Breaking: `ThreadMember#flags` is now a `ThreadMemberFlagsBitField`, not a number. `GuildPreview#emojis` are now `GuildPreviewEmoji`s, with the IDs of their roles and no actions, not `GuildEmoji`s. Thanks [@wolfstarbot](https://github.com/wolfstarbot)!

### Patch Changes

- [#351](https://github.com/wolfstar-project/plugins/pull/351) [`0421443`](https://github.com/wolfstar-project/plugins/commit/04214437367ce65b03fe4741ee547f72fb9c71aa) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!

- [#351](https://github.com/wolfstar-project/plugins/pull/351) [`0421443`](https://github.com/wolfstar-project/plugins/commit/04214437367ce65b03fe4741ee547f72fb9c71aa) - Make `GatewayClient#rest` a getter, so it type-checks with `@wolfstar/http-framework` 7.1 and later, where the base `Client` declares `rest` as an accessor. Thanks [@renovate](https://github.com/apps/renovate)!
- Updated dependencies [[`0421443`](https://github.com/wolfstar-project/plugins/commit/04214437367ce65b03fe4741ee547f72fb9c71aa), [`49d7b5d`](https://github.com/wolfstar-project/plugins/commit/49d7b5db72c816184936e60819b4b3e4d57ba5c5)]:
  - @wolfstar/plugin-cache@0.10.1

## 0.18.0

### Minor Changes

- [#339](https://github.com/wolfstar-project/plugins/pull/339) [`34c9913`](https://github.com/wolfstar-project/plugins/commit/34c991389267f4b4a65849876b4c7df1e0abb22c) - Breaking, under 0.x: remove the `./register` entrypoint. Activate the plugin through its module in `modules` of `stars.config`, or through its `./plugin` factory where it has one.

  Every `@wolfstar/http-framework` peer range is now `^6.1.0 || ^7.0.0`. Framework 3 and 5 are no longer supported.

  If you build with the Stars CLI, list the module in `modules` or set `future.compatibilityVersion: 7`. Older compatibility versions import `<package>/register`, which no longer exists.

### Patch Changes

- Updated dependencies [[`34c9913`](https://github.com/wolfstar-project/plugins/commit/34c991389267f4b4a65849876b4c7df1e0abb22c)]:
  - @wolfstar/plugin-cache@0.10.0

## 0.17.4

### Patch Changes

- [#328](https://github.com/wolfstar-project/plugins/pull/328) [`271985c`](https://github.com/wolfstar-project/plugins/commit/271985ca95ad93326a4d9b6b7dadecab82f9616e) - Fix component accessor types with current Discord API definitions.

- [#329](https://github.com/wolfstar-project/plugins/pull/329) [`9025e2c`](https://github.com/wolfstar-project/plugins/commit/9025e2cd3e8274775caf8f99bf173758e9294553) - Update non-major dependencies.
- Updated dependencies [[`9025e2c`](https://github.com/wolfstar-project/plugins/commit/9025e2cd3e8274775caf8f99bf173758e9294553)]:
  - @wolfstar/plugin-cache@0.9.4

## 0.17.3

### Patch Changes

- [#324](https://github.com/wolfstar-project/plugins/pull/324) [`f1c6620`](https://github.com/wolfstar-project/plugins/commit/f1c66206ee57ac5ac223f883dff65f1d76d5c204) - fix(deps): update wolfstar stack (major) Thanks [@renovate](https://github.com/apps/renovate)!

- [#326](https://github.com/wolfstar-project/plugins/pull/326) [`6930a46`](https://github.com/wolfstar-project/plugins/commit/6930a46206c3326354a7a0032f78e30749ac139a) - Align application webhook edits and section accessory types with the current Discord API types.

## 0.17.2

### Patch Changes

- [#281](https://github.com/wolfstar-project/plugins/pull/281) [`14118e6`](https://github.com/wolfstar-project/plugins/commit/14118e6fe15102791bcc46c6c165944dfcde2dae) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!
- Updated dependencies [[`14118e6`](https://github.com/wolfstar-project/plugins/commit/14118e6fe15102791bcc46c6c165944dfcde2dae)]:
  - @wolfstar/plugin-cache@0.9.3

## 0.17.1

### Patch Changes

- [#307](https://github.com/wolfstar-project/plugins/pull/307) [`97f3ffc`](https://github.com/wolfstar-project/plugins/commit/97f3ffcd91e229f0e3d3ff145899406ee46ba2e2) - fix(deps): update all non-major dependencies

- [#302](https://github.com/wolfstar-project/plugins/pull/302) [`37abb99`](https://github.com/wolfstar-project/plugins/commit/37abb99a6960873866072f8676462b4636efc09a) - fix(deps): update dependency @sapphire/pieces to v5 Thanks [@renovate](https://github.com/apps/renovate)!

- [#307](https://github.com/wolfstar-project/plugins/pull/307) [`97f3ffc`](https://github.com/wolfstar-project/plugins/commit/97f3ffcd91e229f0e3d3ff145899406ee46ba2e2) - `ApplicationCommandManager#fetch` asks `@discordjs/core` for a localized list of commands through its `locale` option (new in `@discordjs/core` 2.7) instead of sending the `X-Discord-Locale` header through `rest.get` itself.
- Updated dependencies [[`97f3ffc`](https://github.com/wolfstar-project/plugins/commit/97f3ffcd91e229f0e3d3ff145899406ee46ba2e2)]:
  - @wolfstar/plugin-cache@0.9.2

## 0.17.0

### Minor Changes

- [#285](https://github.com/wolfstar-project/plugins/pull/285) [`54dbd76`](https://github.com/wolfstar-project/plugins/commit/54dbd7678542cdaff7cd97b076d11271755f6bc8) - `GatewayClient#addDispatchWrapper` runs code around the processing of each dispatch received from Discord, such as a tracing span or an `AsyncLocalStorage` store that the cache writes and listeners run in, and `GatewayClient#addDestroyHook` runs a hook at the end of every `destroy()`, once the shards are disconnected and the dispatches processed, to flush what is left before the process exits.

### Patch Changes

- [#288](https://github.com/wolfstar-project/plugins/pull/288) [`73195fd`](https://github.com/wolfstar-project/plugins/commit/73195fd3f934cdd1c52617becc4ac8c30349dee6) - `addDispatchWrapper` and `addDestroyHook` work when a plugin calls them from `postInitialization`, which runs before the fields of `GatewayClient` are initialized; they threw a `TypeError` about a private member there.

## 0.16.3

### Patch Changes

- [#272](https://github.com/wolfstar-project/plugins/pull/272) [`c31b79b`](https://github.com/wolfstar-project/plugins/commit/c31b79b66d24aee42deac92159a2a5cfd38b8ca4) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!
- Updated dependencies [[`c31b79b`](https://github.com/wolfstar-project/plugins/commit/c31b79b66d24aee42deac92159a2a5cfd38b8ca4)]:
  - @wolfstar/plugin-cache@0.9.1

## 0.16.2

### Patch Changes

- [#275](https://github.com/wolfstar-project/plugins/pull/275) [`c0e5db0`](https://github.com/wolfstar-project/plugins/commit/c0e5db0d40719ab9a650460e030fbf92c6a6e58b) - Accept `@wolfstar/kit` 0.3 and `@wolfstar/schema` 0.12 as peers, next to the previous ranges.

- [#276](https://github.com/wolfstar-project/plugins/pull/276) [`7097a50`](https://github.com/wolfstar-project/plugins/commit/7097a50f36744c4a08084e14695a310542eaad88) - `Message#webhookId`, `applicationId`, `nonce` and `position` are `null` when the message has none, like discord.js, instead of the `undefined` they inherited from `@discordjs/structures`, so a check such as `message.webhookId !== null` no longer takes every message for the one of a webhook.
- Updated dependencies [[`c0e5db0`](https://github.com/wolfstar-project/plugins/commit/c0e5db0d40719ab9a650460e030fbf92c6a6e58b), [`c0e5db0`](https://github.com/wolfstar-project/plugins/commit/c0e5db0d40719ab9a650460e030fbf92c6a6e58b)]:
  - @wolfstar/plugin-cache@0.9.0

## 0.16.1

### Patch Changes

- [#240](https://github.com/wolfstar-project/plugins/pull/240) [`16d62bd`](https://github.com/wolfstar-project/plugins/commit/16d62bdd9a7850d4451082ab6193f8300b924c0b) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!
- Updated dependencies [[`16d62bd`](https://github.com/wolfstar-project/plugins/commit/16d62bdd9a7850d4451082ab6193f8300b924c0b)]:
  - @wolfstar/plugin-cache@0.8.1

## 0.16.0

### Minor Changes

- [#259](https://github.com/wolfstar-project/plugins/pull/259) [`e9c503d`](https://github.com/wolfstar-project/plugins/commit/e9c503da60e60a732bc916250c0d875919a9714c) - Every module sets `meta.configKey`, so an application writes a module's options under its own top-level key of `stars.config` (`api`, `broker`, `cache`, `gateway`, `i18n`, `logger`, `scheduledTasks`, `sharder`, `subcommandsAdvanced`) instead of the `[specifier, options]` tuple of `modules`. The tuple still works and is merged over the key. The key is typed in `defineConfig` once the module is imported in `stars.config.ts`; `cache`, `gateway`, `sharder` and `subcommandsAdvanced` take no options yet and only reserve their name.

  The `@wolfstar/kit` peer range moves from `^0.1.0` to `^0.2.0`, the first version that reads `configKey`, and `@wolfstar/schema` (`^0.9.0`) is a new optional peer that carries the `StarsConfig` type the keys extend. A project on `@wolfstar/kit` 0.1 has to update it.

### Patch Changes

- Updated dependencies [[`e9c503d`](https://github.com/wolfstar-project/plugins/commit/e9c503da60e60a732bc916250c0d875919a9714c)]:
  - @wolfstar/plugin-cache@0.8.0

## 0.15.0

### Minor Changes

- [#252](https://github.com/wolfstar-project/plugins/pull/252) [`97aaaea`](https://github.com/wolfstar-project/plugins/commit/97aaaeaeb348f968a8bbb21d43147cbdd35d0bf1) - Add `ApplicationCommand` and its managers, fetch-only like `WebhookManager`: `client.application.commands` (`ApplicationCommandManager`) and `guild.commands` (`GuildApplicationCommandManager`, a new instance on every access, also `client.guilds.commands(guildId)`) have `fetch`, `create`, `set`, `edit`, `delete`, `commandPath` and the static `transformCommand`, which accepts camel-cased data, raw payloads and builders. `ApplicationCommand` has the command's fields, `edit()`, the `set*()` helpers, `delete()`, `permissions`, `equals(command, enforceOptionOrder?)` (`false` for a foreign argument) and the static `optionsEqual()` and `transformOption()`. `ApplicationCommandPermissionsManager` (`fetch`, `has`, and `set`, `add` and `remove` taking an explicit bearer `token`, with no OAuth handling) reads through the existing `applicationCommandPermissions` cache, kept up to date by `APPLICATION_COMMAND_PERMISSIONS_UPDATE`. `GatewayError` gains the `ApplicationCommandPermissionsTokenMissing` and `GlobalCommandPermissions` codes. `set()` is the bulk overwrite and replaces whatever `@wolfstar/http-framework` registered, nothing calls it for you.

- [#250](https://github.com/wolfstar-project/plugins/pull/250) [`10a18a5`](https://github.com/wolfstar-project/plugins/commit/10a18a5af98fcc5fc46dd923334c7d415af8ce3e) - Add `ApplicationEmoji` and `ApplicationEmojiManager`, discord.js's emojis owned by the application rather than a guild, reachable as `client.application.emojis`. The manager is fetch-only (Discord sends no event for these emojis, so nothing is cached): `fetch()` lists them in a `Collection` and `fetch(id)` gets one, with `create`, `edit`, `delete` and `fetchAuthor`. An `ApplicationEmoji` extends `Emoji` with `author`, `application`, `edit`, `setName`, `delete`, `fetchAuthor` and `equals`, which compares only the ID, name and `animated`, the fields the API sends.

- [#255](https://github.com/wolfstar-project/plugins/pull/255) [`1ca7f9e`](https://github.com/wolfstar-project/plugins/commit/1ca7f9e0a2da15a4b77afc7abe338f96e81b7eac) - `channel.messages.crosspost` takes a message or its ID, and `client.channels.createMessage(channel, options)` sends a message to a channel or its ID, like discord.js.

- [#248](https://github.com/wolfstar-project/plugins/pull/248) [`12a880f`](https://github.com/wolfstar-project/plugins/commit/12a880ffa1c3b3f3f2c4d79f197cb893f3fb5045) - Add `Message#threadable`, like discord.js: whether the bot can start a thread from the message (a text or announcement channel, no thread yet, and `ViewChannel` plus `CreatePublicThreads`). It reads the cache, so it is a promise with an asynchronous cache and throws `ChannelUncached`, `GuildUncachedMe` or `GuildUncached` on a miss, like the other message checks. Unlike discord.js, an administrator bot is threadable, as the API allows it.

- [#253](https://github.com/wolfstar-project/plugins/pull/253) [`17d2cfd`](https://github.com/wolfstar-project/plugins/commit/17d2cfd71cd8a5274ef435a96e059cc0d5df2293) - Add the monetization managers. `client.application.entitlements` is an `EntitlementManager`, cached from `ENTITLEMENT_CREATE`, `ENTITLEMENT_UPDATE` and `ENTITLEMENT_DELETE` (which emit the new `entitlementCreate`, `entitlementUpdate` and `entitlementDelete` events), with `fetch()` for one entitlement or a filtered `Collection`, `createTest()`, `deleteTest()` and `consume()`. `client.application.fetchSKUs()` returns the `SKU`s of the application, and `sku.subscriptions` (or `client.application.subscriptions(sku)`) is a fetch-only `SubscriptionManager`. Adds the `Entitlement`, `SKU` and `Subscription` structures, `SKUFlagsBitField`, and the `EntitlementCreateInvalidOwner` error; `EntitlementResolvable`, `SKUResolvable` and `SubscriptionResolvable` now also accept the structures.

- [#245](https://github.com/wolfstar-project/plugins/pull/245) [`7257223`](https://github.com/wolfstar-project/plugins/commit/7257223baea1785c72737e103243ab381f6f29f7) - Add `RegisterAsDispatchListener`, a `RegisterAsGatewayListener` whose listener runs on one process only: the workers replaying the dispatches while the gateway client forwards them, the gateway client otherwise, so a bot loading the same pieces on both no longer handles each dispatch twice. `GatewayClient` gains `forwardsDispatches` and `markDispatchesForwarded()` for `forwardGatewayDispatches` to set, and `DispatchEventName`, `GatewayOnlyEventName` and `gatewayOnlyEvents` tell the events a worker receives from the ones only the gateway client emits, which the decorator rejects.

- [#249](https://github.com/wolfstar-project/plugins/pull/249) [`e55801b`](https://github.com/wolfstar-project/plugins/commit/e55801b8a33b217dc6ef3ad9b17732962136b7ea) - `transformResolved` now also resolves `messages` (IDs read from the cache of the new `channelId` option, raw data resolved to the cached message or built from it) and `attachments` (built as `Attachment`), like discord.js. `MessageMentions#parsedUsers` now includes the users the payload mentions even when they are not cached, as discord.js does by adding them to its cache; nothing is written to the cache.

- [#254](https://github.com/wolfstar-project/plugins/pull/254) [`b787c53`](https://github.com/wolfstar-project/plugins/commit/b787c53f830a01012ee7c6a43df3c744ae187b80) - Check the options of `threads.create` and the guild-only message paths against discord.js. `ThreadCreateOptions` is now `TextThreadCreateOptions | ForumThreadCreateOptions`, so mixing the options of a thread (`type`, `invitable`) with those of a forum or media post (`message`, `appliedTags`) is a compile error, and throws a `GatewayTypeError` before any request instead of being dropped silently: `ThreadOptionsPostOnly`, `ThreadOptionsThreadOnly`, and, in a forum or media channel without `message`, `ThreadPostMessageRequired`. `ChannelThreadManager` and `ChannelMessageManager` take the channel type as an optional last constructor argument (`channelType`), which `channel.threads` and `channel.messages` pass. In a direct message or group direct message, `messages.crosspost`, `messages.bulkDelete`, and `messages.startThread` now throw `ChannelMessagesGuildOnly` before any request, as discord.js's `DMMessageManager` has no such methods.

### Patch Changes

- [#247](https://github.com/wolfstar-project/plugins/pull/247) [`6012bd9`](https://github.com/wolfstar-project/plugins/commit/6012bd9d16cc73abd5e0c866a6ab2d407e3c3b79) - Track the guilds `clientReady` waits for by shard, like discord.js: a shard's new `READY` now replaces the unavailable guilds its previous one listed instead of adding to them, so a guild the bot left between two `READY`s of a shard (a session invalidated during startup) no longer holds `clientReady` back until `waitGuildTimeout`. The client also stops collecting these guild IDs once `clientReady` fired, where every reconnect's `READY` used to add them to a set that was never emptied.

- [#247](https://github.com/wolfstar-project/plugins/pull/247) [`6012bd9`](https://github.com/wolfstar-project/plugins/commit/6012bd9d16cc73abd5e0c866a6ab2d407e3c3b79) - Forward the `guildDelete` of a guild a `READY` drops: when a `READY` no longer lists a cached guild (the bot left it while offline), `GatewayClient` now emits `dispatch` for the `GUILD_DELETE` it applies, after the cache write and with the cached guild as its state, before `guildDelete`. `forwardGatewayDispatches` publishes it like any other dispatch, so a `plugin-broker` worker's `guildDelete` listeners clean these guilds up too. The made-up dispatch carries `s: 0` and is not emitted as `raw`.

## 0.14.0

### Minor Changes

- [#238](https://github.com/wolfstar-project/plugins/pull/238) [`74ef5dd`](https://github.com/wolfstar-project/plugins/commit/74ef5dd8bac91d23e9dd8f880dadb96053c5137d) - Add `client.application` to `@wolfstar/plugin-gateway`, a `ClientApplication` like discord.js's, with the `Application`, `Team` and `TeamMember` structures. It exists from the construction of the client with only the client ID known (`partial`), unlike discord.js where it is `null` until `READY`; `READY` patches the same instance with the application's flags, and `fetch()` (`GET /applications/@me`) with the rest. It also has `edit()`, `fetchRoleConnectionMetadataRecords()` and `editRoleConnectionMetadataRecords()`, and exposes the install params, integration types config, `owner` (a `Team` or a `User`), the event webhooks and the guild and user install counts.

- [#236](https://github.com/wolfstar-project/plugins/pull/236) [`252038d`](https://github.com/wolfstar-project/plugins/commit/252038da190dbbb4087eca450b0d37127f5078a7) - Add `resolveGuildEmoji(client, emojiId)`, which finds a custom emoji by ID across every cached guild like discord.js's `resolveGuildEmoji`. `MessagePayload` now names URL and path files with the shared `basename` helper.

### Patch Changes

- [#235](https://github.com/wolfstar-project/plugins/pull/235) [`4c38a31`](https://github.com/wolfstar-project/plugins/commit/4c38a319a2531d205f55ef8f5782915c4ee1896d) - Keep the single-call checks that stay right on a cache miss: `GuildMemberRoleManager#fetchHighest`, `GuildMember#fetchPermissions` and `GuildMember#fetchPermissionsIn` are no longer `@deprecated`, reversing part of the deprecation of the `fetch*` twins. The getters they mirror (`roles.highest`, `permissions`, `permissionsIn`, `manageable`, `kickable`, `bannable`, `moderatable`) skip a role the cache lacks without an error, so a hierarchy or permission check can under-report with a filtered cache or a `plugin-broker` worker. Their docs and the README now say so and point at the `fetch*` call or `roles.fetch()`.

## 0.13.0

### Minor Changes

- [#230](https://github.com/wolfstar-project/plugins/pull/230) [`5d22131`](https://github.com/wolfstar-project/plugins/commit/5d2213114d1142bbd345d12b85de7c0df1ee20c4) - Add `AttachmentBuilder` to `@wolfstar/plugin-gateway`, like discord.js: `new AttachmentBuilder(file, { name, description })` with the chainable `setFile`, `setName`, `setDescription`, `setSpoiler`, `setTitle`, `setDuration` and `setWaveform`, the `spoiler` getter, `toJSON()`, and `AttachmentBuilder.from(other)` to copy a builder, a payload or a received `Attachment`. Pass it in the `files` of a message. `Attachment#attachment` now returns the URL of a received attachment, as in discord.js.

## 0.12.0

### Minor Changes

- [#222](https://github.com/wolfstar-project/plugins/pull/222) [`ff72647`](https://github.com/wolfstar-project/plugins/commit/ff72647f1f5935d64988276084fc30037e854e13) - Add `category.children` and `answer.voters` to `@wolfstar/plugin-gateway`, after discord.js. `category.children` is a `CategoryChannelChildManager`: its `cache` lists the cached channels of the category (a promise with an asynchronous cache), `create()` makes a channel inside it, and `resolve()`/`resolveId()` look one up. `answer.voters` is a `PollAnswerVoterManager` whose `fetch()` lists the users who voted for the answer; `fetchVoters()` now goes through it.

  Unlike discord.js, `children.cache` is read from the channel store on each access, so a store that cannot enumerate its entries throws `CacheNotIterable`, and `create()` rejects a category as the channel type. `answer.voters` has no `cache`.

- [#226](https://github.com/wolfstar-project/plugins/pull/226) [`9eff0b0`](https://github.com/wolfstar-project/plugins/commit/9eff0b0cf7a53c0da115fabfa219b1edad2a1d15) - Add `GuildManager#fetchSoundboardSounds(guildIds, options?)` to `@wolfstar/plugin-gateway`, which requests the soundboard sounds of several guilds over the gateway (opcode 31) like discord.js, caches them, and resolves with a `Collection` of each guild's sounds. It sends one request per shard and waits for the `SOUNDBOARD_SOUNDS` reply of every guild, rejecting with the new `GuildSoundboardSoundsTimeoutError` (listing the guilds still missing) when they take longer than `time` (10 seconds by default, restarted by each reply).

  The replies carry no nonce, so only the process that sent the request resolves it, and a reply arriving after the timeout is only cached.

- [#221](https://github.com/wolfstar-project/plugins/pull/221) [`3a209a4`](https://github.com/wolfstar-project/plugins/commit/3a209a4f63a1886831d7e20d2aba800f26ffa90d) - Add small manager methods of discord.js to `@wolfstar/plugin-gateway`: `DataManager#valueOf()` (the manager's cache), `GuildEmojiManager#resolveIdentifier()`, `GuildManager#widgetImageURL(guild, style?)` and `GuildChannelManager#channelCountWithoutThreads`.

  Unlike discord.js, `resolveIdentifier` throws for a value it cannot resolve instead of returning `null` (an uncached emoji ID still answers `null`), and `channelCountWithoutThreads` throws `CacheNotIterable` when the channel store cannot enumerate its entries.

- [#223](https://github.com/wolfstar-project/plugins/pull/223) [`4748f09`](https://github.com/wolfstar-project/plugins/commit/4748f09609e664fad9eede140da141d9f5efa1cc) - Add the status and start time of voice channels to `@wolfstar/plugin-gateway`, after discord.js. `VoiceChannel` gets `status`, `voiceStartTimestamp` and `voiceStartAt` (all `null` until Discord sends them) and `setStatus()`. The new `voiceChannelStatusUpdate` and `voiceChannelStartTimeUpdate` events carry the channel before and after, and `client.channels.requestInfo()` (also `guild.requestChannelInfo()`) asks a guild's shard for the info over the gateway, resolving once the `channelInfo` reply is cached or rejecting with a `GuildChannelInfoTimeoutError`.

  Requests for one guild run one after the other, because Discord's reply has no nonce, and only the process that sent a request resolves it. A `GUILD_CREATE` resets both fields to `null`.

- [#219](https://github.com/wolfstar-project/plugins/pull/219) [`3954f0f`](https://github.com/wolfstar-project/plugins/commit/3954f0f5b527b1a6aab2b33a6bc95b2ce3aa9ab1) - Add the managers of a guild, whose cache is keyed by the entity's ID alone, like discord.js: `guild.members`, `guild.roles`, `guild.voiceStates` and `guild.presences`, also reachable as `client.guilds.members(guildId)`, `roles(guildId)`, `voiceStates(guildId)` and `presences(guildId)`. `guild.members.cache.get(userId)` replaces `client.members.cache.get(client.members.resolveKey(guildId, userId))`, which keeps working. Each manager has the methods of the client's one with the guild's ID filled in (`guild.members.kick(userId)`, `guild.roles.create(options)`, ...), and `channel.messages` and `thread.members` gain the same `cache`. `guild.members.me` is a getter, like discord.js's. They are the client's managers themselves, built with a guild's ID as an optional second argument and typed `GuildMemberManager<true>`, `RoleManager<true>`, `VoiceStateManager<true>` and `PresenceManager<true>`: the classes gain an `InGuild` type parameter (`false` by default, so existing code is unaffected) and a `guildId` property. On the client's manager `me` is now a property holding the function rather than a prototype method, called the same way (`client.members.me(guildId)`).

### Patch Changes

- [#225](https://github.com/wolfstar-project/plugins/pull/225) [`cd3dcda`](https://github.com/wolfstar-project/plugins/commit/cd3dcda2fff021d63091faeb3ada2545585bfae4) - Fix `GatewayClient` never becoming ready when its shards resume a stored session (`sessionStore`). A shard that resumes gets `RESUMED` and no `READY`, so `clientReady` was never emitted, `isClientReady()` stayed `false` and `client.user` stayed `null`. The client now restores `client.user` from the cache, or from `GET /users/@me` when the cache does not hold it, and emits `clientReady` once every shard is ready, whether it got there through `READY` or `RESUMED`. A failed restore is reported through `error` and does not hold `clientReady` back.
- Updated dependencies [[`4748f09`](https://github.com/wolfstar-project/plugins/commit/4748f09609e664fad9eede140da141d9f5efa1cc)]:
  - @wolfstar/plugin-cache@0.7.0

## 0.11.0

### Minor Changes

- [#206](https://github.com/wolfstar-project/plugins/pull/206) [`9f3c365`](https://github.com/wolfstar-project/plugins/commit/9f3c36517ca1dd48c448e7a889991e171c1a370d) - Make `bulkDelete` match discord.js's `TextBasedChannel#bulkDelete`. It accepts messages, message IDs, a `Collection` of messages, or a count, throws a `TypeError` (`MessageBulkDeleteType`) for anything else, and resolves to a `Collection<string, Message | PartialMessage | undefined>` of the deleted messages by ID: the cached message, else a partial one with `Partials.Message`, else `undefined`. This applies to `MessageManager#bulkDelete`, `ChannelMessageManager#bulkDelete` and the channels' `bulkDelete`. Add the `PartialMessage` type.

  `bulkDelete` moves to the new `TextGuildChannelMixin`, applied to guild text, announcement, voice, stage and thread channels. `DMChannel` and `GroupDMChannel` no longer have it, as in discord.js: Discord refuses it there.

  Breaking, under 0.x: `bulkDelete` resolved to the deleted IDs (`string[]`), and now resolves to a `Collection` keyed by them. Use `[...deleted.keys()]` for the IDs.

- [#218](https://github.com/wolfstar-project/plugins/pull/218) [`f1c99b5`](https://github.com/wolfstar-project/plugins/commit/f1c99b543cacb5878db6735441581f78e9b80453) - Align `equals()` with discord.js (v14 and v15 share the same comparisons) on every structure that has one.

  New: `GuildChannel#equals`, on every guild channel and thread (ID, type, name, topic, position, and permission overwrites in any order; the category is not compared, as in discord.js), and `SoundboardSound#equals`. Both accept the structure or its raw payload.

  Changed comparisons:

  - `Message#equals(message, rawData?)` compares the ID, author, content, `nonce`, `tts`, the attachments by ID, and the embeds through `Embed#equals`. With `rawData`, it also compares `mention_everyone` and the timestamps. A raw embed update (no author, no attachments) only compares the ID and the number of embeds. `pinned` and the content of attachments are no longer compared.
  - `Embed#equals` deep-compares two embeds, and compares a raw embed field by field (author, color, description, footer, image, thumbnail, timestamp as a date, title, URL, video, fields with a missing `inline` as `false`, provider), so `type` and proxy URLs no longer matter there.
  - `Guild#equals` compares the ID, `available`, name, icon, splashes, owner, `memberCount`, `large`, verification level, and features in order. The AFK and system channels, content filter, MFA level, banner, description and vanity code are no longer compared.
  - `GuildMember#equals` also compares `partial`, banner, `pending`, the avatar decoration and the nameplate, and compares roles in order.
  - `Role#equals` compares the three `colors` instead of `color`.
  - `User#equals` also compares the avatar decoration SKU, the nameplate and the primary guild.
  - `Sticker#equals` also compares the type, pack and sort value against a sticker, and only the ID, description, name and tags against a raw sticker. `GuildEmoji#equals` only compares the ID, name and roles against a raw emoji.

  `Guild#equals`, `GuildMember#equals`, `Sticker#equals`, `GuildEmoji#equals`, `GuildChannel#equals` and `SoundboardSound#equals` take `unknown` and return `false` for a foreign argument instead of throwing; `Role#equals`, `User#equals`, `Embed#equals` and `Message#equals` accept `null` and `undefined`.

  None of this affects `messageUpdate` or the other update events, which do not rely on `equals`; `emojiUpdate` and `stickerUpdate` still do.

- [#201](https://github.com/wolfstar-project/plugins/pull/201) [`786d644`](https://github.com/wolfstar-project/plugins/commit/786d64426da646eb9ee3ceae7395e7d24a752d96) - `GuildMemberRoleManager#partial` reads `member.partial`, like discord.js, so a member's roles tell they are not known when the member is partial (built from its IDs alone for `Partials.GuildMember`).

- [#202](https://github.com/wolfstar-project/plugins/pull/202) [`3be7397`](https://github.com/wolfstar-project/plugins/commit/3be739713ad44da13586b0986324ad8e494557a4) - Add `Guild#searchMessages(options?)` and `client.guilds.searchMessages(guildId, options?)`, the guild message search of discord.js (`GET /guilds/{guild.id}/messages/search`). The ID options take the usual resolvables, the result holds `Collection`s of `messages`, `threads` and `threadMembers` (by thread, then user) with `totalResults`, `doingDeepHistoricalIndex` and `documentsIndexed`, and the results are cached unless `cache: false`. While Discord indexes the guild the search waits the `retry_after` and retries, or throws `SearchIndexNotYetAvailable` with `retryOnMissingIndex: false`; a `signal` cancels the request and the wait. A query over the documented limits (content, slop, channels, limit, offset) throws a `GatewayRangeError` before the request.

- [#206](https://github.com/wolfstar-project/plugins/pull/206) [`9f3c365`](https://github.com/wolfstar-project/plugins/commit/9f3c36517ca1dd48c448e7a889991e171c1a370d) - Make `Message` match discord.js's typings. `Message<InGuild>` is generic: `guildId`, `guild`, `channel` and `mentions` narrow with it, and `inGuild()` narrows to `Message<true>`. `PartialMessage` is now a `Partialize` of `Message`, with `partial: true` while `Message#partial` is `false`, so `partial` narrows a `Message | PartialMessage`. Add `MessageSnapshot`, `OmitPartialGroupDMChannel`, `GuildTextBasedChannel`, `If` and `Partialize`. `edit`, `delete`, `pin`, `unpin`, `crosspost`, `suppressEmbeds`, `removeAttachments`, `reply` and `forward` resolve to messages that are never from a group DM.

  Add `Message#fetch(force)` (answers from the cache with `false`), `Message#sharedClientTheme`, `Message#resolveComponent()` and `Message#fetchWebhook()` (rejects with the `WebhookMessage` and `WebhookApplication` errors). `Message#forward()` now accepts a channel as well as its ID.

  Breaking, under 0.x: `PartialMessage` is no longer assignable to `Message`. Narrow with `message.partial` before using one as a `Message`.

  The `messageUpdate`, `messageDelete`, `messageDeleteBulk` and reaction events still type their messages as `Message`, even though `Partials.Message` makes them hand out partial ones at runtime. Widening them to `Message | PartialMessage`, as discord.js does, would break listeners and is left to a follow-up.

- [#201](https://github.com/wolfstar-project/plugins/pull/201) [`786d644`](https://github.com/wolfstar-project/plugins/commit/786d64426da646eb9ee3ceae7395e7d24a752d96) - Add the `PartialGuildMember` type and `GuildMember#isPartial()`, a type guard narrowing to it. The `guildMemberUpdate` (old member), `guildMemberRemove` (member) and `typingStart` (`Typing#member`) payloads are now typed as `GuildMember | PartialGuildMember | null`, since they hand out a partial member for an uncached one with `Partials.GuildMember`.

  `joinedAt` and `joinedTimestamp` stay `| null` on `GuildMember`: Discord types `joined_at` as nullable on gateway member payloads, so `partial` alone can not narrow them to a date. A listener that passes the old member or the removed member to code expecting a plain `GuildMember` now has to narrow it with `isPartial()` first.

- [#197](https://github.com/wolfstar-project/plugins/pull/197) [`2dd4393`](https://github.com/wolfstar-project/plugins/commit/2dd43933337833d86cebea9cdc6a11e8d62b05d7) - `client.presences.resolve` and `resolveId` accept a `PresenceResolvable` (a `Presence`, a `GuildMember`, a `User`, a `ThreadMember`, a `Message`, or a user ID), like discord.js. `resolveId` returns the user ID, where it used to answer `null` for a `Presence`, and `resolve(value, guildId?)` reads the cached presence of the user in the member's, message's or given guild, answering `null` on a miss, a DM message, or an uncached entity.

  **Breaking:** `presences.resolve(string)` now takes a user ID, not the cache key. Read a key with `presences.cache.get(presences.resolveKey(guildId, userId))`.

## 0.10.0

### Minor Changes

- [#191](https://github.com/wolfstar-project/plugins/pull/191) [`57913c1`](https://github.com/wolfstar-project/plugins/commit/57913c1e8eca39ab74d2641b0857d8922e8f9347) - Add `@wolfstar/plugin-gateway/module`: list it in `modules` in `stars.config` to add the package to the auto imports. It needs framework 6.1 and the optional `@wolfstar/kit` peer; the main entrypoint is unchanged.

### Patch Changes

- Updated dependencies [[`69129e9`](https://github.com/wolfstar-project/plugins/commit/69129e9910c83f973701d55611ddd123b88d39c4)]:
  - @wolfstar/plugin-cache@0.6.0

## 0.9.1

### Patch Changes

- [#176](https://github.com/wolfstar-project/plugins/pull/176) [`c989f83`](https://github.com/wolfstar-project/plugins/commit/c989f8396af21be2038ffbb513e38eb1189ccbde) - Accept `@wolfstar/http-framework` v6 in the peer range (`|| ^6.0.0`).

## 0.9.0

### Minor Changes

- [#163](https://github.com/wolfstar-project/plugins/pull/163) [`31568d2`](https://github.com/wolfstar-project/plugins/commit/31568d2b4d4c3c26f2311432ae30b01a5561ef80) - **Breaking:** managers now expose the discord.js RFC `Cache` as `manager.cache`, built by a client-level `cacheConstructor`.

  - **New default.** Without a cache option, every entity is cached in memory by `CollectionCache`, a `Collection` of structure instances that updates patch in place. Pass `cache: null` to cache nothing (the previous default).
  - **Memory.** The default keeps every received entity in memory until a dispatch removes it: nothing expires. Bound it with the new `cacheOptions` (`cacheOptions: { messages: { maxSize: 1_000 } }`, the oldest entry of the whole entity is evicted first, not per channel as discord.js does for messages; `0` holds nothing), with `policies.filter` (`policies: { users: { filter: (user) => !user.bot } }`), or cache nothing with `cache: null`.
  - **Instances.** Only `manager.cache.get` (and `fetch` / `resolve`, which read it) returns the cached instance. The structures delivered by events (the message of `messageCreate`, the `new` of update events) and by `listCached` are freshly built, and a structure's `guild` relation is a copy of the cached guild. The previous state of update and delete events is a copy of the cached instance, carrying the relations of its last read.
  - `cacheConstructor` receives `(creator, name, options)`, `options` being the exported `CacheConstructorOptions`: `keyOf`, `refresh`, and the entity's `cacheOptions`. Extending `CollectionCache` is the recommended way; a cache that is not a `Map` gets no dispatch cascades, `READY` reconciliation, emoji / sticker diff events, or `listCached`.
  - `manager.cache` is always defined: `get`, `set`, `has`, `delete`, `add`, `clear`, `getSize`, `construct`, and `synchronous`. `CollectionCache`, `EntityStoreCache`, `NullCache`, and the `Cache` / `CacheConstructor` types are exported.
  - `cache` / `makeCache` (`@wolfstar/plugin-cache`) keep working: managers view the raw stores through `EntityStoreCache`. `cacheConstructor` and `cacheOptions` cannot be combined with them (it throws), and `cache: null` wins over both.
  - Managers follow `BaseManager → DataManager → CachedManager`. `BaseManager` is now the root class, no longer an alias of `CachedManager`. `DataManager` adds `resolveId`.
  - Removed `manager.get()`, `manager.cached()`, `manager.construct()`, `manager.hydrate()`, `manager.resolveData()`, and `manager.entity`. `createStructure` is the protected structure creator; `_add`'s options are `{ id, extras }`.
  - `_add` returns the cached instance, patched, or a clone with `cache: false`.

  | Before                                      | After                                                                  |
  | ------------------------------------------- | ---------------------------------------------------------------------- |
  | `client.users.get(id)`                      | `client.users.cache.get(id)`                                           |
  | `client.members.get(guildId, userId)`       | `client.members.cache.get(client.members.resolveKey(guildId, userId))` |
  | `client.users.cached(id)`                   | `client.users.cache.get(id)`                                           |
  | `client.users.cache?.get(id)` (raw)         | `client.cache?.users?.get(id)`                                         |
  | `client.users.construct(raw)`               | `client.users.cache.construct(raw)`                                    |
  | `new GatewayClient({ intents })` (no cache) | `new GatewayClient({ intents, cache: null })`                          |

- [#175](https://github.com/wolfstar-project/plugins/pull/175) [`3e8edb7`](https://github.com/wolfstar-project/plugins/commit/3e8edb73155407a663bafc20bbc7e1cb7f666a8a) - Add discord.js-style sweepers and cache limits. The `sweepers` client option and `client.sweepers` (`Sweepers`, with `sweepMessages`, `sweepUsers`, `sweepThreads`, ..., `filterByLifetime` and `outdatedThreadSweepFilter`) evict entries of the instance caches on a timer or on demand, emitting `cacheSweep`. `cacheOptions.<entity>.keepOverLimit` mirrors `LimitedCollection#keepOverLimit`, and `cacheWithLimits` and `DefaultSweeperSettings` are ready-made presets. Sweepers cannot be combined with `cache` or `makeCache`.

- [#174](https://github.com/wolfstar-project/plugins/pull/174) [`32dadb5`](https://github.com/wolfstar-project/plugins/commit/32dadb5c844c719a7a096a5e4e7c2d7ce7db36a4) - Deprecate the derived `fetch*` twins of discord.js's getters, and remove `Message#fetchEditable`.

  - **Removed**: `Message#fetchEditable()`. It compared two IDs and never awaited, so use the `Message#editable` getter.
  - **Deprecated**, to be removed in a later release: `GuildMember#fetchPermissions`, `fetchPermissionsIn`, `fetchManageable`, `fetchKickable`, `fetchBannable`, `fetchModeratable`, `fetchDisplayColor`, `fetchDisplayHexColor`; `Message#fetchDeletable`, `fetchBulkDeletable`, `fetchPinnable`, `fetchCrosspostable`; `Role#fetchEditable`, `fetchPermissionsIn`; `fetchPermissionsFor` and `fetchPermissionsLocked` on guild channels; `GuildEmoji#fetchDeletable`, `GuildInvite#fetchDeletable`; `GuildMemberRoleManager#fetchHighest`, `fetchHoist`, `fetchColor`, `fetchIcon`, `fetchPremiumSubscriberRole`, `fetchBotRole`. Each points at its getter in its `@deprecated` notice.
  - **Kept**: every entity fetch (`fetchGuild`, `fetchChannel`, `fetchMember`, `client.members.fetchMe`, `roles.fetch()`, ...) and `GuildMember#fetchPresence`, which is the only way to read a presence with an asynchronous cache.
  - **Migrating** when the cache may lack an entity (a size-limited or filtered cache, a `plugin-broker` worker): fetch it (`client.guilds.fetch(guildId)`, `client.members.fetchMe(guildId)`, `member.roles.fetch()`), then read the getter.

- [#168](https://github.com/wolfstar-project/plugins/pull/168) [`8780f43`](https://github.com/wolfstar-project/plugins/commit/8780f43239145b7ad21d1f3dcd03f934264eab9b) - Let a `GatewayClient` that never connects to Discord receive the events of another process's client. The `dispatch` event gains a trailing `state` argument (what the dispatch's handler read before the cache write, e.g. the cached message a `MESSAGE_UPDATE` replaces), `serializeDispatchState`/`reviveDispatchState` carry that state across processes as raw API data (`DispatchStateCodecs`), and `replayDispatch`/`replayDispatchTypes` handle a dispatch another process wrote to the shared cache, emitting `raw` (as a full gateway payload, with `op` and the optional sequence number `s`) and the matching event without reading or writing the cache and without emitting `dispatch`. `replayDispatch` awaits asynchronous listeners and rejects when one fails, and a `USER_UPDATE` for the bot's own user now builds `client.user` when it is still `null` instead of emitting a plain `User`.

- [#166](https://github.com/wolfstar-project/plugins/pull/166) [`dbc7962`](https://github.com/wolfstar-project/plugins/commit/dbc7962e5637a68bef23e3026178688cd760c04f) - **Breaking:** discord.js parity for a member's roles, an emoji's roles, and `UserManager`.

  `GuildMemberRoleManager` (`member.roles`):

  - **Breaking:** built from the member, `new GuildMemberRoleManager(member)`, instead of `(client, guildId, userId, roleIds)`. It exposes `member` and `guild`; `guildId`, `userId` and `ids` are kept.
  - **Breaking:** `add` / `remove` always resolve to the updated `GuildMember`: a copy of the member for a single role (it resolved to `void`), the patched member for several. `set` resolves to the member it patched.
  - `add` / `remove` / `set` accept a `Role`, an ID, an array of either, or a `Collection` of roles. So do `member.edit({ roles })` and `client.members.add(…, { roles })`.
  - New `cache`: a `Collection<Snowflake, Role>` of the member's cached roles, `@everyone` included, uncached roles skipped.
  - New `highest`, `hoist`, `color`, `icon`, `premiumSubscriberRole` and `botRole` getters, read from `cache`. The `fetch*` methods stay, as the variants that fall back to the API.
  - New `clone()`.
  - `color` / `fetchColor()` pick the highest role with a `colors.primaryColor`, as discord.js does.

  `GuildEmojiRoleManager` (`emoji.roles`):

  - **Breaking:** built from the emoji, `new GuildEmojiRoleManager(emoji)`, exposing `emoji` and `guild`.
  - `add` / `remove` / `set` accept `Role`s, IDs, arrays and a `Collection`, and resolve to the emoji they patched. So do the `roles` of `GuildEmojiCreateOptions` / `GuildEmojiEditOptions`.
  - New `cache` and `clone()`.

  `cache` and the getters are `Awaitable`, the one difference from discord.js: synchronous with the default `CollectionCache`, a promise with an asynchronous store. `highest` is `Role | null`, as `@everyone` may not be cached.

  `UserManager`:

  - **Breaking:** `createDM(user, { cache, force })` returns the cached direct message channel instead of always calling the API; pass `force: true` for the previous behaviour.
  - **Breaking:** `deleteDM(user)` closes the cached channel, and throws `UserNoDMChannel` when there is none, instead of opening one first.
  - New `dmChannel(user)` and `User#dmChannel`: the cached direct message channel with a user, `null` when there is none.
  - `User#createDM(force?)` and `GuildMember#createDM(force?)`.
  - `resolve` / `resolveId` / `fetch` / `send` / `createDM` / `deleteDM` accept a `UserResolvable`: a `User`, a `GuildMember`, a `ThreadMember`, a `Message` (its author), or an ID.

  The cached channel is looked up by scanning the channel cache, which is only done on a synchronous cache that can enumerate its entries (`CollectionCache`, the in-memory stores). With `cache: null` or an asynchronous store such as Redis, `dmChannel` is `null`, `createDM` always calls the API, and `deleteDM` asks Discord for the channel first without throwing.

  New error codes: `InvalidType`, `InvalidElement` (an invalid role resolvable) and `UserNoDMChannel`. The `RoleResolvables` and `CreateDMOptions` types are exported.

- [#167](https://github.com/wolfstar-project/plugins/pull/167) [`a08f774`](https://github.com/wolfstar-project/plugins/commit/a08f77471aaf7e5070fd44aed788ec51ffbdf9b0) - `client.members.me(guildId)`: the bot's own member in a guild, read from the cache alone, like discord.js's `guild.members.me`. It is `null` when the member is not cached, and `Awaitable`: synchronous with the default `CollectionCache`, a promise with an asynchronous store. `fetchMe(guildId)` stays as the variant that falls back to the API.

- [#169](https://github.com/wolfstar-project/plugins/pull/169) [`6468763`](https://github.com/wolfstar-project/plugins/commit/646876363da7dc2b730a8fb7ed3011cd11a38859) - discord.js parity for the structure members that had its names but not its contracts.

  **Breaking (`@wolfstar/plugin-gateway`):**

  - `Message#react()` resolves to the `MessageReaction` instead of the message, and counts the bot on the message and on its cached entry. `MessageReaction#react()` bumps its counts too.
  - `Message#attachments`, `Message#stickers`, `Message#messageSnapshots` and `ReactionManager#cache` are `Collection`s instead of arrays: use `.first()`, `.size`, `.get(id)`. Reactions are keyed by emoji ID, or name for Unicode emojis. The `messageReactionRemoveAll` event carries a `Collection` as well.
  - `Message#stickers` holds partial `Sticker` structures instead of raw sticker items (`format_type` → `format`).
  - `Message#partial` is `true` when the message lacks its content, not only its author.
  - `valueOf()` of a structure is its ID when it has one, so structures compare and sort by ID.

  `@wolfstar/plugin-cache`: a `MESSAGE_REACTION_ADD` for the bot's own reaction is no longer counted when the cached reaction already has `me` set.

- [#170](https://github.com/wolfstar-project/plugins/pull/170) [`5a50497`](https://github.com/wolfstar-project/plugins/commit/5a50497887c4cc18178d753ae140ab1702254673) - discord.js's synchronous getters, read from the cache.

  - **Derived getters**, next to their `fetch*` twins: `GuildMember#permissions`, `permissionsIn(channel)`, `manageable`, `kickable`, `bannable`, `moderatable`, `displayColor`, `displayHexColor`; `Message#editable`, `deletable`, `bulkDeletable`, `pinnable`, `crosspostable`; `Role#editable`, `Role#permissionsIn(channel)`; `permissionsFor(target)` on guild channels; `GuildEmoji#deletable`, `GuildInvite#deletable`. They read the cache alone and never call the API. An entity they need that is not cached throws `GuildUncached`, `GuildUncachedMe`, `ChannelUncached`, or `GuildMemberUncached`; roles that are not cached are skipped, as in discord.js.
  - **Asynchronous caches** (e.g. a Redis store): the same getters answer a promise, read from the cache alone, so `await member.permissions` works there too. Declare `interface GatewayCacheConfig { asynchronous: true }` in a `declare module "@wolfstar/plugin-gateway"` block to have them typed as promises (`CacheRead<T>`). Without the declaration they are typed as plain values, like discord.js's.
  - **Relation getters** (`message.guild`, `message.channel`, `member.guild`, `member.voice`, `channel.parent`, `reaction.message`, ...) fall back to a synchronous read of the cache when the manager did not resolve the relation, so structures built by hand, and structures built before their relation was cached, find it. They stay `null` with an asynchronous cache and never throw. `permissionsLocked` benefits from it.
  - New error codes: `GuildUncached`, `GuildUncachedMe`, `GuildMemberUncached`, `ChannelUncached`.

### Patch Changes

- Updated dependencies [[`6468763`](https://github.com/wolfstar-project/plugins/commit/646876363da7dc2b730a8fb7ed3011cd11a38859)]:
  - @wolfstar/plugin-cache@0.5.1

## 0.8.0

### Minor Changes

- [#157](https://github.com/wolfstar-project/plugins/pull/157) [`3e54036`](https://github.com/wolfstar-project/plugins/commit/3e54036948f43f58ea852bbfe8aa729057a7cbfa) - Add `parseEmoji` and `resolvePartialEmoji` utilities (discord.js `Util` parity). `ReactionEmoji.resolveIdentifier`, `ReactionEmoji.resolvePartial`, and poll answer emojis now share them, so a bare emoji ID given as a poll answer emoji is sent as an ID instead of a name.

- [#160](https://github.com/wolfstar-project/plugins/pull/160) [`b7efc3d`](https://github.com/wolfstar-project/plugins/commit/b7efc3d578280d5859c7288c7fe0dfd3e59f11c0) - Move channels and roles among their sorted siblings like discord.js, and add `transformResolved`:

  - `GuildChannelManager.setPosition` and `fetchSorted`: a channel is now moved among the channels of its category and group (text-like, voice, or categories). `GuildChannel#setPosition`'s position is an index among them (or an offset with `relative`), no longer a raw position.
  - `RoleManager.setPosition` and `Role#setPosition` move a role among the sorted roles of its guild and accept `{ relative, reason }` (a plain reason string still works). An index out of range leaves the roles where they are.
  - `computePositions` computes the positions such a move sends. `moveElementInArray` no longer moves the last element when the element is missing.
  - `transformResolved` resolves users, members, roles, and channels, by ID from the cache or from raw data, into structures. `client.messages` builds a message's `MessageMentions` with it.

- [#154](https://github.com/wolfstar-project/plugins/pull/154) [`8bb49ef`](https://github.com/wolfstar-project/plugins/commit/8bb49efb8e1d336a05bea55c8a1853a67a349f10) - Add every `*Resolvable` type from discord.js (`ChannelResolvable`, `GuildResolvable`, `UserResolvable`, `RoleResolvable`, `MessageResolvable`, `ColorResolvable`, `DateResolvable`, ...) mapped onto the package's structures, the `ThreadChannel`/`GuildBasedChannel`/`NonThreadGuildBasedChannel`/`TextBasedChannel`/`VoiceBasedChannel`/`GuildInvitableChannel` channel groups, `Colors` and `resolveColor`, and `ApplicationFlagsBitField`.

- [#158](https://github.com/wolfstar-project/plugins/pull/158) [`53aee8f`](https://github.com/wolfstar-project/plugins/commit/53aee8f3c5c3adbaae9b1843a4aa213b5ffbccd8) - Add discord.js's serializers: `Transformers` (`toSnakeCase` and a `transformAPI*`/`transform*` pair for auto moderation triggers and actions, forum tags and default reactions, scheduled event recurrence rules and metadata, incidents, role tags, audit log changes, avatar decorations, collectibles, primary guilds, message references, activities, calls, role subscriptions, crossposted channels, interaction metadata, and embed assets), `DataResolver` (`resolveFile`, `resolveBase64`, `resolveImage`, `resolveInviteCode`, `resolveGuildTemplateCode`, `InvitesPattern`, `GuildTemplatesPattern`), and the helpers of `Util` (`flatten`, `cleanContent`, `cleanCodeBlockContent`, `parseWebhookURL`, `verifyString`, `discordSort`, `moveElementInArray`, `getSortableGroupTypes`, `makeError`, `makePlainError`, `basename`, `findName`, `resolveSKUId`).

  **Breaking:** like discord.js, these getters now return camel-cased objects instead of the raw API ones: `AutoModerationRule#triggerMetadata`/`#actions`, `AutoModerationActionExecution#action`, `ForumChannel`/`MediaChannel#availableTags`/`#defaultReactionEmoji`, `GuildScheduledEvent#recurrenceRule`, `Guild#incidentsData` (and `setIncidentActions`' result), `User#avatarDecorationData`/`#collectibles`/`#primaryGuild`, `GuildMember#avatarDecorationData`, `Role#tags`, `Message#reference`/`#activity`/`#interactionMetadata`/`#call`/`#roleSubscriptionData`, `MessageMentions#crosspostedChannels`, `GuildAuditLogsEntry#changes` (`old`/`new`), and `Embed#thumbnail`/`#image`/`#video`/`#author`/`#footer`. `Message#messageSnapshots` now returns `Message` structures. `toJSON()` still returns the raw data.

  Options accept discord.js's camel-cased shapes as well as the raw ones (auto moderation triggers and actions, forum tags, default reactions, recurrence rules), images (icons, avatars, banners, splashes, emojis, scheduled event covers) accept contents, paths, URLs, streams, and blobs besides data URIs, soundboard sounds likewise (with a `contentType` option), and invite and template codes are extracted from their URLs. Adds `GuildScheduledEvent#entityMetadata` and `GuildMember#collectibles`.

## 0.7.0

### Minor Changes

- [#151](https://github.com/wolfstar-project/plugins/pull/151) [`8d75381`](https://github.com/wolfstar-project/plugins/commit/8d753813fcdc11a5f0cae5b6d1b3053044859a62) - Add component structures like discord.js': `ActionRow`, `InteractiveButtonComponent`, `LinkButtonComponent`, `PremiumButtonComponent`, the five select menus, `TextInputComponent`, `ContainerComponent`, `SectionComponent`, `TextDisplayComponent`, `ThumbnailComponent`, `MediaGalleryComponent` (with `MediaGalleryItem` and `UnfurledMediaItem`), `FileComponent`, `SeparatorComponent`, `LabelComponent`, `FileUploadComponent`, `RadioGroupComponent`, `CheckboxGroupComponent`, and `CheckboxComponent`, all extending a common `Component`. `createComponent()` builds the matching class for raw component data, and `findComponentByCustomId()` searches a component tree.

  **Breaking:** `Message#components` now returns these structures instead of the raw API data. Call `toJSON()` on them to get the raw components back.

- [#152](https://github.com/wolfstar-project/plugins/pull/152) [`d853792`](https://github.com/wolfstar-project/plugins/commit/d853792733a8fe3fb81f754d079cc7df9d042cd3) - Add discord.js-style errors: every error thrown or emitted by the package is now a `GatewayError`, `GatewayTypeError`, or `GatewayRangeError` carrying a `code` from `GatewayErrorCodes`, with its message in `GatewayErrorMessages`. `DispatchTimeoutError`, `GuildMembersTimeoutError`, `GuildMembersRateLimitError`, and `GatewaySessionStoreError` extend `GatewayError`, so their `name` now includes the code (e.g. `GuildMembersTimeoutError [GuildMembersTimeout]`). Adapted from discord.js (Apache-2.0).

## 0.6.0

### Minor Changes

- [#149](https://github.com/wolfstar-project/plugins/pull/149) [`a2da4d8`](https://github.com/wolfstar-project/plugins/commit/a2da4d886a9e6b2f4ed54f6ba79b93bdd076746e) - Align the managers with the discord.js RFC [#11426](https://github.com/wolfstar-project/plugins/issues/11426) (zero caching, complete flexibility):

  - Add the `makeCache`, `policies`, and `cacheErrors` options. `makeCache(entity)` creates the store of each entity kind, `null` not to cache it, and is called once per entity kind when the client is constructed; `policies` decide entry by entry what gets cached and for how long, for dispatches and managers alike; `cacheErrors` (`"miss"` by default, or `"throw"`) decides what the managers do when a store fails, always emitting the new `cacheError` event.
  - Managers build structures with `construct` (the RFC's `StructureCreator`, `createStructure` is kept as a deprecated alias), write through the store's `upsert`, and `CachedManager` is also exported as `BaseManager`.
  - Every feature now works with any subset of entity caches, or none: `GUILD_EMOJIS_UPDATE` and `GUILD_STICKERS_UPDATE` always emit the new `guildEmojisUpdate` / `guildStickersUpdate` events (the granular diff events still need a cache), permission overwrite types and member roles are read from one guild roles request without a roles cache, `presences.fetch` explains presences only come from the gateway, and `thread.joined` is `null` when it cannot be told.

  Migration: `thread.joined` is now `boolean | null`; `listCached` throws a `TypeError` for a store that cannot enumerate its entries.

### Patch Changes

- Updated dependencies [[`a2da4d8`](https://github.com/wolfstar-project/plugins/commit/a2da4d886a9e6b2f4ed54f6ba79b93bdd076746e)]:
  - @wolfstar/plugin-cache@0.5.0

## 0.5.0

### Minor Changes

- [#147](https://github.com/wolfstar-project/plugins/pull/147) [`77aa9cc`](https://github.com/wolfstar-project/plugins/commit/77aa9cc4602b6b77fd38decbea103e644cd7b9af) - Add the `dispatch` event (`GatewayEvents.Dispatch`), emitted for every gateway dispatch once it is written to the cache, before the matching event: unlike `raw`, a listener reading the cache sees the dispatch applied. `@wolfstar/plugin-broker`'s `forwardGatewayDispatches` relies on it.

## 0.4.0

### Minor Changes

- [#145](https://github.com/wolfstar-project/plugins/pull/145) [`3e429e5`](https://github.com/wolfstar-project/plugins/commit/3e429e5265427cd2565811b6df418ac2db75fd2c) - - Add `GatewayEvents`, an enum mirroring the keys of `GatewayEventMap`, like `@wolfstar/http-framework`'s own `Events`: `client.on(GatewayEvents.MessageCreate, ...)` is interchangeable with the string literal `client.on("messageCreate", ...)`. The internal dispatch table now emits through it.
  - Add the `clientReady` event, like discord.js's `Client#clientReady`: emitted once, after every shard the client manages has connected and every guild `READY` listed as initially unavailable became available, or the new `waitGuildTimeout` option (`15_000` ms by default, matching discord.js's, skipped without the `Guilds` intent) elapses. `waitGuildTimeout` only bounds the wait on guilds: it never lets `clientReady` fire before every shard has connected, however long that takes. `GatewayClient` gains `clientReadyTimestamp`, `clientReadyAt`, and `isClientReady()`.

## 0.3.0

### Minor Changes

- [#142](https://github.com/wolfstar-project/plugins/pull/142) [`0cb30b9`](https://github.com/wolfstar-project/plugins/commit/0cb30b93ce163edfe38647e8719faad92f8a01d3) - Bring the structures closer to discord.js:

  - Every structure exposes `client`, the `GatewayClient` whose manager built it (the most recently constructed one for structures built by hand), like discord.js's `Base#client`. It is neither serialized by `toJSON` nor cached.
  - Add `MessagePayload`, which normalizes message options like discord.js's: camel case options, builders, `reply` and `forward` shortcuts, stickers, polls, and files from paths, URLs, streams, or buffers. Every `send`/`edit`/`reply` accepts either the options or a `MessagePayload`.
  - Add `WebhookMixin`, the token-based members `Webhook` posts through (`send`, `editMessage`, `deleteMessage`, `fetchMessage`, `url`, ...), factored out ahead of the other classes that will share it.
  - `GatewayClient` exposes `rest`, the `REST` manager the gateway and every manager's API calls go through, like discord.js's `Client#rest`.
  - Resolve related structures from the cache, as synchronous getters like discord.js's, alongside the existing `fetch*()` methods. Managers resolve them when they build a structure (synchronously with a synchronous cache), and a patch changing a related ID drops the stale relation. Missing entries fall back to the payload where it carries the entity, like discord.js, else to `null`:
    - Channels: `parent` and `permissionsLocked` on guild channels and threads, `joined` on threads, `recipient`/`recipientId` on direct messages, `stageInstance` on stage channels, and `channel` on their permission overwrites.
    - Guilds: `afkChannel`, `systemChannel`, `widgetChannel`, `rulesChannel`, `publicUpdatesChannel`, and `safetyAlertsChannel`. A guild resolved as the relation of another structure (`message.guild`, ...) does not read them upfront; its getters then look them up in a synchronous cache.
    - Members: `voice` and `presence`. Thread members: `thread` and `user`. Voice states: `channel`. `typingStart`'s `Typing`: `channel`, `user`, `guild`, and the cached `member`.
    - Messages: the cached `thread`; `mentions` with cached users and members, plus `roles`, `channels`, `parsedUsers`, and `guild`; `cleanContent` now names cached roles and channels. Reactions: `message`, and `emoji` as the cached custom emoji of the message's guild. Polls: `message` and `channel`; answers: `poll` and the cached custom `emoji`.
    - Audit log entries: `target` (the cached guild, channel, user, role, invite, webhook, emoji, integration, stage instance, sticker, scheduled event, soundboard sound, or auto moderation rule, else a structure or object built from the entry's changes) and `targetType`.
    - Auto moderation executions: `member`, `channel`, and `autoModerationRule`. Stage instances: `guildScheduledEvent`. Soundboard sounds: `emoji`. Integrations: `role`. Guild templates: the cached `creator`.
    - Invites: `channel`, the cached channel before the payload's partial one, also for `client.fetchInvite()`.
    - Welcome channels: `channel` and the cached custom `emoji`. Onboardings: `defaultChannels`; prompts: `guild`; options: `guild`, `channels`, `roles`, and the cached custom `emoji`.

  Type changes: `BaseInvite.channel` is `AnyChannel | APIInviteChannel | null`; `MessageReaction.emoji`, `PollAnswer.emoji`, `SoundboardSound.emoji`, `WelcomeChannel.emoji`, and `GuildOnboardingPromptOption.emoji` may be a `GuildEmoji`; `WelcomeChannel` gains `channel`.

  Fix: `Message#reply()` no longer hardcodes `failIfNotExists` to `false`; it now defaults like every other `reply`, to `GatewayClientOptions.failIfNotExists ?? true`.

  Breaking: `GatewayClient#core` is now protected, like the RFC `next` `Client`'s. Use the new `client.api` (the same `@discordjs/core` `API`), `client.rest`, and `client.gateway` instead of `client.core.api`, `client.core.rest`, and `client.core.gateway`.

  Add `Partials` and the `partials` client option, like discord.js's. With a partial enabled, an event about an uncached message, user, member, thread member, scheduled event, soundboard sound, poll, or direct message receives a structure built from the dispatch's IDs (`partial` is `true`, `fetch()` completes it) instead of `null`. Unlike discord.js, events are still emitted without it, so the default behavior is unchanged. `User`, `GuildMember`, `Message`, `MessageReaction`, `ThreadMember`, `GuildScheduledEvent`, `Poll`, `PollAnswer`, `SoundboardSound`, and channels gain `partial`; `ThreadMember`, `GuildScheduledEvent`, `Poll`, and `SoundboardSound` gain `fetch()`.

### Patch Changes

- Updated dependencies [[`f8a0bc0`](https://github.com/wolfstar-project/plugins/commit/f8a0bc06386884d5b3b1b631f3fd428cb5a79f46)]:
  - @wolfstar/plugin-cache@0.4.0

## 0.2.0

### Minor Changes

- [#130](https://github.com/wolfstar-project/plugins/pull/130) [`5f8c91c`](https://github.com/wolfstar-project/plugins/commit/5f8c91c9e0216aaf70b110a54b9018fdfaaf0ee7) - Register every `GatewayClient` as `container.gatewayClient`, typed as `GatewayClient`, so pieces reach its managers through `this.container.gatewayClient` without `getGatewayClient()` or a cast. `container.client` keeps the base `Client` type, since a module augmentation cannot redeclare it.

- [#138](https://github.com/wolfstar-project/plugins/pull/138) [`d7c1b3f`](https://github.com/wolfstar-project/plugins/commit/d7c1b3fb1b8423ca55076e8168d711d2a0a387f2) - Extend `@discordjs/structures`' own classes instead of reimplementing them: `User`, `Message`, `Attachment`, `Embed`, `MessageReaction` (`Reaction`), `Poll`, `PollAnswer`, `Emoji`, `BaseInvite` (`Invite`), `Presence`, `Activity`, `VoiceState`, `Webhook`, `Sticker`, `StickerPack`, `SoundboardSound`, `StageInstance`, `AutoModerationRule`, and every channel type now inherit from their counterparts, keeping only the members they add or whose semantics are stricter. The structures without a counterpart still extend its base `Structure`. The source is now organized in one folder per domain (`channels/`, `messages/`, `users/`, ...), each with an `index.ts`.

  New exports: `StructureMixin` (relations, public `kPatch`/`kClone`, and parsed timestamps, mixed into every structure), `initStructure`, and `MixinTypes`.

  Breaking type changes, following `@discordjs/structures`:

  - Getters that now come from `@discordjs/structures` return `undefined` rather than `null` when the field is absent (e.g. `Attachment.description`, `Message.webhookId`, `BaseInvite.maxAge`, `Webhook.token`, `VoiceState.guildId`, `Activity.applicationId`).
  - Overridden getters are typed by `@discordjs/structures` (e.g. `TextChannel.nsfw` is `boolean | undefined`) even though ours still return a default.
  - `Channel.flags` is a frozen `ChannelFlagsBitField` rather than a `number`; `isThread()` and `isDMBased()` are `@discordjs/structures`' type guards.
  - `Embed.timestamp` is the timestamp in milliseconds rather than the ISO string.
  - `MessageReaction.burstColors` holds numbers rather than `#rrggbb` strings.
  - `VoiceState.requestToSpeakTimestamp` is the raw ISO string rather than milliseconds: use `requestToSpeakAt` for a `Date`.

- [#126](https://github.com/wolfstar-project/plugins/pull/126) [`d6dc821`](https://github.com/wolfstar-project/plugins/commit/d6dc821d3619a59258c3fd71cc22b3d166ffbdc2) - Request guild members over the gateway (`REQUEST_GUILD_MEMBERS`) with `client.members.request(guildId, options)` or `guild.requestMembers(options)`, discord.js's `guild.members.fetch()`: every member, a `query`, or up to 100 `userIds`, resolving with the `GuildMember`s once the last `GUILD_MEMBERS_CHUNK` of the request's nonce is cached. It rejects with the new `GuildMembersTimeoutError` when the chunks stop arriving, or `GuildMembersRateLimitError` when Discord answers with `RATE_LIMITED`. Every chunk is also emitted as the new `guildMembersChunk` event (`members`, `guild | null`, `data`).

- [#128](https://github.com/wolfstar-project/plugins/pull/128) [`b2ff9ed`](https://github.com/wolfstar-project/plugins/commit/b2ff9ed2e20cae0e48f49ce4e38d02784bbc88b0) - Resume gateway sessions across restarts. `GatewayClient` gains a `sessionStore` option (and `sessionStoreTimeout`), read once per shard and mirrored in memory, with background writes collapsed per shard; store failures are reported as `GatewaySessionStoreError`s and fall back to identifying. `GatewayClient#destroy({ resumable: true })` closes the shards with a resumable code and keeps their sessions stored, for the next process to resume them. `@wolfstar/plugin-cache` ships `createRedisSessionStore`, with a `ttl` (10 minutes by default), and the `GatewaySessionStore`/`GatewaySessionInfo` types.

- [#131](https://github.com/wolfstar-project/plugins/pull/131) [`4203b27`](https://github.com/wolfstar-project/plugins/commit/4203b27e9f518a94cfabd6cb9443713853ae9aa3) - Add a synchronous read path for in-memory caches. `EntityCache` gains an optional, readonly `synchronous` flag, `true` on `MemoryEntityCache` (`createInMemoryCache`) and `false` on `RedisEntityCache` (`createRedisCache`, compressed or not); a store leaving it out is treated as asynchronous. Every `CachedManager` gains `cached(...ids)`, which takes the same arguments as `get` and returns the same structure, relations included, without a promise: `client.members.cached(guildId, userId)`. It returns `undefined` on a miss or without a cache, and throws a `TypeError` on an asynchronous cache instead of reporting a miss it cannot know about. The existing asynchronous methods are unchanged.

### Patch Changes

- [#132](https://github.com/wolfstar-project/plugins/pull/132) [`5e1ac23`](https://github.com/wolfstar-project/plugins/commit/5e1ac23370c481962be408c21d832cce5a2ffda6) - fix(deps): update all non-major dependencies Thanks [@renovate](https://github.com/apps/renovate)!

- [#135](https://github.com/wolfstar-project/plugins/pull/135) [`caea598`](https://github.com/wolfstar-project/plugins/commit/caea598b9baaf9e4876dabc907d3981ff5e5a326) - fix(deps): update dependency @discordjs/structures to v1.0.0-pr-11602.1789066132-275cd4b42 Thanks [@renovate](https://github.com/apps/renovate)!

- [#134](https://github.com/wolfstar-project/plugins/pull/134) [`7d78af1`](https://github.com/wolfstar-project/plugins/commit/7d78af11709f72b935640eeec7685875346e0434) - Remove the README's "Subpath exports" section: `@wolfstar/plugin-gateway/rest` and `@wolfstar/plugin-gateway/ws` were never exported (importing them failed with `ERR_PACKAGE_PATH_NOT_EXPORTED`). Depend on `@discordjs/rest` and `@discordjs/ws` directly instead.

- [#123](https://github.com/wolfstar-project/plugins/pull/123) [`354dec1`](https://github.com/wolfstar-project/plugins/commit/354dec1644b9485375a642b7fcd733cbe52b5489) - Add a `./register` subpath export. The Stars CLI build imports `<name>/register` for every `@wolfstar/plugin-*` dependency of a project, so these packages crashed their consumers at startup with `ERR_PACKAGE_PATH_NOT_EXPORTED`. The entrypoint is a no-op: none of them has an `@wolfstar/http-framework` `Plugin` hook to register.
- Updated dependencies [[`b2ff9ed`](https://github.com/wolfstar-project/plugins/commit/b2ff9ed2e20cae0e48f49ce4e38d02784bbc88b0), [`354dec1`](https://github.com/wolfstar-project/plugins/commit/354dec1644b9485375a642b7fcd733cbe52b5489), [`4203b27`](https://github.com/wolfstar-project/plugins/commit/4203b27e9f518a94cfabd6cb9443713853ae9aa3)]:
  - @wolfstar/plugin-cache@0.3.0

## 0.1.1

### Patch Changes

- Updated dependencies [[`f762ba2`](https://github.com/wolfstar-project/plugins/commit/f762ba27b3ad58b05129cea11e81822d5af78663)]:
  - @wolfstar/plugin-cache@0.2.0

## 0.1.0

### Minor Changes

- [#105](https://github.com/wolfstar-project/plugins/pull/105) [`c7f73dc`](https://github.com/wolfstar-project/plugins/commit/c7f73dca7eb7305c82b856842527973ddbfee0a3) - Bring guild channels to discord.js parity: `edit`, `setName`, `clone`, the per-type setters, `setParent`/`lockPermissions`/`setPosition`, a `PermissionOverwriteManager` with `PermissionOverwrites`, `guild.channels` (`GuildChannelManager`: create, fetch, setPositions), and channel permissions with overwrites (`channel.fetchPermissionsFor`, `member.fetchPermissionsIn`, `role.fetchPermissionsIn`, `computeChannelPermissions`), now used by the message permission checks.

- [#113](https://github.com/wolfstar-project/plugins/pull/113) [`2c5f29d`](https://github.com/wolfstar-project/plugins/commit/2c5f29df9f53c96993755859f8cb6935a4309d4b) - Add gateway actions and a unified startup method, use `@discordjs/core` for API operations, optimize structure data during construction and patches, and provide a standalone gateway cache adapter.

- [#98](https://github.com/wolfstar-project/plugins/pull/98) [`3fb3e5d`](https://github.com/wolfstar-project/plugins/commit/3fb3e5df51c47e4b401830c3d6180ed59c45d90a) - Bring guilds to discord.js parity (every field, editing, invites pause, incident actions, leave and delete, preview, vanity data, voice regions) and add emojis, stickers, sticker packs, and invites with their guild managers, `client.fetchInvite`, `client.fetchSticker`, `client.fetchStickerPacks`, `client.fetchVoiceRegions`, and the `emojiCreate`/`emojiUpdate`/`emojiDelete`, `stickerCreate`/`stickerUpdate`/`stickerDelete`, `inviteCreate`, and `inviteDelete` events.

- [#110](https://github.com/wolfstar-project/plugins/pull/110) [`769d943`](https://github.com/wolfstar-project/plugins/commit/769d943f0606c90cad08db5dd4f8eec179de215d) - Add scheduled events (`GuildScheduledEvent`, `guild.scheduledEvents`, subscribers), stage instances (`StageInstance`, `guild.stageInstances`, `StageChannel#createStageInstance`/`fetchStageInstance`), and soundboard sounds (`SoundboardSound`, `guild.soundboardSounds`, `client.fetchDefaultSoundboardSounds`, `VoiceChannel#sendSoundboardSound`), with their gateway events.

- [#111](https://github.com/wolfstar-project/plugins/pull/111) [`2e8ff40`](https://github.com/wolfstar-project/plugins/commit/2e8ff40c6ad94a325e7331bc3271a5a64bc1ca8f) - Add integrations (`Integration`, `guild.integrations`, `integrationCreate`/`Update`/`Delete` and `guildIntegrationsUpdate` events), guild templates (`GuildTemplate`, `client.templates`, `client.fetchGuildTemplate`), welcome screens (`WelcomeScreen`), widgets (`Widget`, `client.fetchGuildWidget`, `guild.setWidgetSettings`), and onboarding (`GuildOnboarding`). Audit log pages now return `Integration`s.

- [#102](https://github.com/wolfstar-project/plugins/pull/102) [`ba2423d`](https://github.com/wolfstar-project/plugins/commit/ba2423d44e1215b50b9ac44423073c5aa67620e8) - Add discord.js's `CachedManager#_add` and `DataManager#resolve` to every manager: API payloads are merged into the cached entry, and structures resolve their relations from the cache, so `message.author`, `message.member`, `member.user`, `emoji.author`, `sticker.user`, and `invite.inviter` are the entries of `client.users` and `client.members` rather than the copies embedded in the payload.

- [#101](https://github.com/wolfstar-project/plugins/pull/101) [`4c60620`](https://github.com/wolfstar-project/plugins/commit/4c60620c74c845709f5b4a1fc37ea20ac7885a6f) - Bring messages to discord.js parity: `Attachment`, `Embed`, `MessageMentions`, `MessageReaction`, `Poll`, `PollAnswer`, and `ReactionEmoji` structures, `Message` actions (`reply`, `edit`, `forward`, `pin`, `react`, `crosspost`, `startThread`, `suppressEmbeds`, ...) and async permission checks, `ReactionManager`/`ReactionUserManager`, every message and reaction route on `client.messages` (list, send, bulk delete, pins, crosspost, polls), and `messages`/`send`/`sendTyping`/`bulkDelete` on text channels.

- [#109](https://github.com/wolfstar-project/plugins/pull/109) [`6a9b360`](https://github.com/wolfstar-project/plugins/commit/6a9b360e2b55ac2c557bc5c44c2fce0a03bd221e) - Add moderation: `GuildBan` with `guild.bans` (list, fetch, create, remove, bulk create), audit logs with `guild.fetchAuditLogs()` and `GuildAuditLogsEntry`, auto moderation with `AutoModerationRule`, `guild.autoModerationRules`, and `AutoModerationActionExecution`, and the `guildBanAdd`, `guildBanRemove`, `guildAuditLogEntryCreate`, `autoModerationRuleCreate`/`Update`/`Delete`, and `autoModerationActionExecution` events.

- [#104](https://github.com/wolfstar-project/plugins/pull/104) [`90d77c9`](https://github.com/wolfstar-project/plugins/commit/90d77c9d08ef6a859977084418f0da3cd42d8e83) - Emit `messageReactionAdd`, `messageReactionRemove`, `messageReactionRemoveAll`, `messageReactionRemoveEmoji`, `messagePollVoteAdd`, and `messagePollVoteRemove`, with reactions and poll answers read from the cached message after the dispatch is counted into it.

- [#103](https://github.com/wolfstar-project/plugins/pull/103) [`5f897c6`](https://github.com/wolfstar-project/plugins/commit/5f897c6b113f03e35ee301664554a913e74ec379) - Resolve `guild` from the cache on every guild structure (channels, threads, members, roles, messages, emojis, stickers, invites) and `channel` on messages, like discord.js, with `fetchGuild()` for when the guild is not cached. Structures keep their resolved relations under the exported `kRelations` symbol, and clones keep them.

- [#107](https://github.com/wolfstar-project/plugins/pull/107) [`11d87b2`](https://github.com/wolfstar-project/plugins/commit/11d87b2fc3d976f79aaaea80abc9b6cf44c14b34) - Bring threads to discord.js parity: `channel.threads` (`create`, forum posts included, `fetchActive`, `fetchArchived`), thread setters (`setArchived`, `setLocked`, `setInvitable`, `setAutoArchiveDuration`, `setAppliedTags`), `join`/`leave`, `fetchStarterMessage`, `fetchOwner`, `ThreadMember` with `client.threadMembers` and `thread.members`, `guild.fetchActiveThreads`, and the `threadListSync`, `threadMemberUpdate`, and `threadMembersUpdate` events.

- [#97](https://github.com/wolfstar-project/plugins/pull/97) [`d145ace`](https://github.com/wolfstar-project/plugins/commit/d145acef0531f92fd389e7b7d037daa6627fe52f) - Bring users, guild members and roles to discord.js parity: every API field, CDN URLs, `ClientUser` (profile edits and presence on every shard), `GuildMemberRoleManager`, permission computation, member moderation (edit, timeout, kick, ban, bulk ban, prune), member listing and search, and role creation, editing, positioning and deletion. `Role#permissions` is now a `PermissionsBitField` instead of a `bigint`.

- [#108](https://github.com/wolfstar-project/plugins/pull/108) [`fb1bc9b`](https://github.com/wolfstar-project/plugins/commit/fb1bc9b7da424764559ce40bd5fa63d22b4cc305) - Add voice states and presences: `VoiceState` (mute, deafen, move, disconnect, stage speaker requests), `Presence` with `Activity` and `RichPresenceAssets`, `client.voiceStates` and `client.presences`, `member.fetchVoiceState()` and `member.fetchPresence()`, and the `voiceStateUpdate` and `presenceUpdate` events.

- [#106](https://github.com/wolfstar-project/plugins/pull/106) [`6659e67`](https://github.com/wolfstar-project/plugins/commit/6659e67b45bf3ccf8961cc0828ad299acf57579a) - Add webhooks: the `Webhook` structure (send, edit, delete, and fetch, edit, or delete its messages with its token), `client.webhooks` and `client.fetchWebhook`, `fetchWebhooks`/`createWebhook` on the channels that support them (`ChannelWebhooksMixin`), `guild.fetchWebhooks`, and `AnnouncementChannel#addFollower`.

- [#93](https://github.com/wolfstar-project/plugins/pull/93) [`c576cfb`](https://github.com/wolfstar-project/plugins/commit/c576cfbcdad34979906d59b23dd91d49ab6161a9) - Add `@wolfstar/plugin-gateway`, implementing the Gateway RFC ([#54](https://github.com/wolfstar-project/plugins/issues/54)). `GatewayClient` extends the framework's `Client` with a Discord gateway connection (through `@discordjs/ws`), per-entity managers (`users`, `guilds`, `channels`, `threads`, `messages`, `members`, `roles`) reading from an optional `@wolfstar/plugin-cache` cache, and events carrying structures (`Message`, `User`, `Guild`, ...) instead of raw payloads. Gateway events can be handled from the `listeners` directory with `EventGatewayListener`, optionally through the `RegisterAsGatewayListener` decorator.

### Patch Changes

- [#95](https://github.com/wolfstar-project/plugins/pull/95) [`c525730`](https://github.com/wolfstar-project/plugins/commit/c52573080f49f9a8fdfa3539d52676ee5c266027) - Process dispatches in per-guild partitions instead of one queue per shard, report dispatches slower than `dispatchTimeout`, add a `cacheFailure` policy (`"skip"` or `"emitUncached"`), accept `{ force, cache }` options on managers' `fetch`, and drop the cached guilds a new `READY` no longer lists. `READY` itself is always emitted, even when the cache fails.

- [#117](https://github.com/wolfstar-project/plugins/pull/117) [`4033d65`](https://github.com/wolfstar-project/plugins/commit/4033d65865913aa3329e693da90243c95e4ed0f9) - Fix `Role#fetchPermissionsIn` failing to type-check under TypeScript 5.9, which broke the API documentation build.
- Updated dependencies [[`90d77c9`](https://github.com/wolfstar-project/plugins/commit/90d77c9d08ef6a859977084418f0da3cd42d8e83), [`7db3af5`](https://github.com/wolfstar-project/plugins/commit/7db3af571b8d27e6becc36581b0984d5099887bb), [`769d943`](https://github.com/wolfstar-project/plugins/commit/769d943f0606c90cad08db5dd4f8eec179de215d), [`2c5f29d`](https://github.com/wolfstar-project/plugins/commit/2c5f29df9f53c96993755859f8cb6935a4309d4b), [`6da7e99`](https://github.com/wolfstar-project/plugins/commit/6da7e999286e3d3fa755334882dea76e643ab336)]:
  - @wolfstar/plugin-cache@0.1.0
