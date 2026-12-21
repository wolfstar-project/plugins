# `plugin-gateway` components (roadmap PR B) — plan

Spec: [`2026-12-21-discordjs-gap-roadmap-design.md`](../specs/2026-12-21-discordjs-gap-roadmap-design.md), group B.
Tracking issue: #354.

## Findings

- `discord-api-types@0.38.63` (installed) has every type: `APICollapsibleComponent`, `APIOverflowMenuComponent`,
  `APIMenuActionItemComponent`, `APIColorPickerComponent`, `ThumbnailSize`.
- The pinned `@discordjs/structures` build has no base for the collapsible, overflow menu, menu action item or color
  picker components. The new classes extend this package's `Component`, like `CheckboxGroupComponent`. No pin bump.
- Verify items:
  - `FileComponent#name` and `size`: the `@discordjs/structures` base has them. Nothing to add.
  - `PremiumButtonComponent#skuId`: the base has it. Nothing to add.
  - `Embed#audio`: missing. Added, with `audio` in `Embed#equals`, like discord.js.
- discord.js has no color picker structure; it reads the color only on modal submit. This package has a class for each
  other label child, so it adds `ColorPickerComponent` for the same reason.

## Tasks

- [x] 1. Failing tests in `tests/components.test.ts` and `tests/equals.test.ts`.
- [x] 2. `CollapsibleComponent`, `CollapsibleItem`, `OverflowMenuComponent`, `OverflowMenuGroup`,
      `MenuActionItemComponent`, `ColorPickerComponent`; wired in `createComponent`, `ComponentOf` and the unions.
- [x] 3. `findComponentByCustomId` searches overflow menus and collapsible items, recursively like discord.js.
- [x] 4. `ThumbnailComponent#size`, `Embed#audio`.
- [x] 5. Changeset and quality gates. The README lists no component classes, so it has no change.

## Decisions

- Nullable getters return `null`, like discord.js and the existing `LabelComponent#description`.
- The new classes are `@unstable` upstream. They carry no stability promise beyond the raw types.
