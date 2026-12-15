# `@wolfstar/plugin-command-data` plan

Spec: `docs/superpowers/specs/2026-12-15-plugin-command-data-design.md`. Issue: #313.

1. Scaffold `packages/plugin-command-data` after `plugin-api` (`./plugin`, `./module`, `./register`), peers on
   `@wolfstar/http-framework` `^6.4.0 || ^7.0.0` and `@wolfstar/plugin-api` `^4.0.0`.
2. `src/lib/auth.ts`: `resolveAuth` (token, function, `false`; throws without `auth`).
3. `src/lib/DeployedCommandsCache.ts`, `src/lib/errors.ts`: ttl cache with in-flight sharing, REST error mapping.
4. `src/lib/routes.ts`, `src/plugin.ts`, `src/module.ts`: the two routes and their loading.
5. Tests in `packages/plugin-command-data/tests` over a real `Client` + `plugin-api` server on a random port; alias
   `@wolfstar/plugin-api` to its sources in `vitest.config.ts`; add the module to `tests/module-config-keys.test.ts`.
6. New-package checklist: `labels.yml`, `labeler.yml`, `semantic-pull-requests.yml` scopes, root README table,
   `AGENTS.md`, changeset.
