# `@wolfstar/plugin-linked-roles` plan

Design: [`2026-12-15-plugin-linked-roles-design.md`](../specs/2026-12-15-plugin-linked-roles-design.md). Issue #310.

One PR, `feat: add plugin-linked-roles` (the scope is not in `semantic-pull-requests.yml` yet, which validates titles
against the base branch).

- [x] Package scaffold: `package.json` (peers `@wolfstar/http-framework`, `@wolfstar/plugin-api`, `@wolfstar/kit`,
      optional `@wolfstar/schema`), `tsconfig.json`, `tsconfig.consumption.json`, `tsdown.config.ts`.
- [x] `lib/types.ts`: `MetadataType`, `defineMetadata`, `defineCheckers`, `MetadataCheckers`.
- [x] `lib/state.ts`: signed, single-use `state` with a TTL.
- [x] `lib/discord.ts`: token exchange, `GET /oauth2/@me`, role connection `PUT`, metadata schema `PUT`.
- [x] `lib/LinkedRoles.ts`: `deploy()`, `createAuthorizeUrl()`, `handleCallback()`.
- [x] `routes/`: verify, callback, optional deploy.
- [x] `plugin.ts`, `module.ts`, `register.ts`, `index.ts`.
- [x] Tests with `fetch` mocked and an in-process HTTP harness: the full flow, every state rejection with zero Discord
      calls, missing `code`, Discord errors, checker failures, no secret in the logs, and a type-level test.
- [x] Wiring: root `typecheck` script, `knip.json`, `vitest.config.ts` alias for `plugin-api`, `labels.yml`,
      `labeler.yml`, the README table, `tests/module-entries.test.ts`, `tests/module-config-keys.test.ts`, `AGENTS.md`.
- [x] Minor changeset.

Follow-up PR: add `plugin-linked-roles` to the `scopes` list of `semantic-pull-requests.yml`.
