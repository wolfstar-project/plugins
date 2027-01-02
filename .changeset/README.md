# Releasing with Changesets

plugins uses [`@changesets/cli`](https://github.com/changesets/changesets) v3 for monorepo releases.
Each `@wolfstar/*` package is versioned independently according to the changesets included in each release.

Changesets v3 requires Node `^22.11 || ^24 || >=26` and pnpm `>=10` — both already pinned by
`mise.toml` and `packageManager`. Changelog and changeset files are formatted with oxfmt
(`"format": "oxfmt"` in `config.json`).

---

## Development workflow: adding a changeset

Every pull request that changes publishable package code **must** include a changeset file.

```sh
pnpm changeset
```

The interactive CLI will ask:

1. Which packages are affected
2. Bump type: `patch` / `minor` / `major`
3. A short summary for the changelog

This creates a `.changeset/<random-slug>.md` file. Commit it alongside your code changes.

If a change does not need a release (docs, CI-only, etc.), run:

```sh
pnpm changeset add --empty
```

Optional metadata in the changeset summary (parsed by `.changeset/generator.ts`):

- `pr: #123` — link the entry to a pull request
- `commit: abc1234` — link to a specific commit
- `author: @username` — credit a contributor in the changelog

---

## One-time setup (required before first release)

### 1. Configure the WolfStar Automation GitHub App

Install the organization-owned app on this repository with **Contents: Read and
write** and **Pull requests: Read and write**. The workflows mint short-lived,
repository-scoped installation tokens; the snapshot job's changelog lookup
uses the built-in read-only workflow token instead.

In **Settings → Secrets and variables → Actions**, add the app's Client ID as
the variable `APP_CLIENT_ID` and the PEM as the secret `APP_PRIVATE_KEY`.
Configure both before merging the migration. Keep the legacy PAT until the
release, label and Renovate workflows have been verified.

The documentation workflow also requires this app installed on
`wolfstar-project/docs`. It only requests access to that target when opening
or updating the generated documentation PR.

For brand-new packages only, configure the optional repository secret
`NPM_STAGE_TOKEN` to stage the first version. Use a short-lived, granular npm
token limited to the packages being bootstrapped; remove it afterward.

### 2. npm trusted publishing

npm authentication for existing packages uses **trusted publishing (OIDC)**, not a token secret — see below.

Both the `snapshot` and `release` jobs authenticate to npm via
[OIDC trusted publishing](https://docs.npmjs.com/trusted-publishers/) instead of a
long-lived `NPM_PUBLISH_TOKEN`. Each of the 4 `@wolfstar/*` packages already has a
**Trusted Publisher** configured on npmjs.com, so no secret is needed here.

Adding a new publishable package requires the same **per-package, one-time setup on
npmjs.com** (cannot be done from this repo):

1. Go to the new package's **Settings** page on npmjs.com and add a **Trusted
   Publisher**:
   - Publisher: **GitHub Actions**
   - Organization/user: `wolfstar-project`
   - Repository: `plugins`
   - Workflow filename: `release.yml`
   - Environment: leave empty (the workflow does not use a GitHub Environment)
2. `repository.url` in the package's `package.json` must exactly match the GitHub repo
   (`wolfstar-project/plugins`) — trusted publishing matches on it.
3. New package names must exist on npm before their Trusted Publisher can be configured.
   `release.yml` registers them: when a release includes a package whose only versions on npm
   are placeholders (`0.0.0-*`) or that is not on npm at all, `scripts/publish-with-staging.mjs`
   **stages** its real version (`changeset publish --stage`) instead of publishing it, and
   publishes every other package through OIDC as usual. npm creates the package with a public
   `0.0.0-stage` placeholder when it stages a name for the first time.
   - It needs the repository secret `NPM_STAGE_TOKEN`: a granular access token with the
     shortest practical expiry, restricted to the package(s) being bootstrapped (or the
     `@wolfstar` scope only while onboarding new packages), and rotated or removed once their
     Trusted Publishers are configured. Staging needs no 2FA, and `scripts/publish-with-staging.mjs`
     strips `NPM_STAGE_TOKEN` and `NODE_AUTH_TOKEN` from `process.env` before `pnpm build` and
     every child process other than the staging command. Without the secret, new packages are
     skipped with a workflow warning and the rest of the release goes ahead.
   - Approve the staged version on npmjs.com (or `npm stage list <name>` then
     `npm stage approve <stage-id>`, which asks for 2FA). The next release run sees a real version
     and publishes the package through OIDC from then on, once its Trusted Publisher is
     configured. A staged version is not tagged in git or announced until then.
   - A package that needs a new package (as a dependency, optional dependency or non-optional
     peer dependency, directly or through another package) is held back with it: the release
     does not publish a version nobody can install. A later run publishes it once the new
     package has a real release.
   - A version that is already staged is not staged again on the next push. If staging fails
     (an expired or too narrow `NPM_STAGE_TOKEN` is the usual cause) the step ends with an
     `::error::` annotation naming the token; the packages that publish through OIDC have been
     published, tagged and announced, but the step still fails, so check the token first and
     re-run the job.
   - The `@next` snapshot job never stages: it skips a new package.
   - A staged version cannot be published over: approve or `npm stage reject` it before
     publishing the same version another way.
   - By hand, you can still register a name with `pnpm stage publish --access public` from a
     temporary directory holding a minimal package. Local staging and publishing require the
     approval described in `AGENTS.md`.

Provenance attestations are generated automatically under trusted publishing — no
`NPM_CONFIG_PROVENANCE` flag needed.

### 3. Install the autofix.ci GitHub App (optional)

`.github/workflows/autofix.yml` uses the [autofix.ci](https://autofix.ci) GitHub App to
push lint/format fixes back to PR branches. Install it at <https://github.com/apps/autofix-ci>.

---

## Release runbook

### Cutting a stable release

1. Merge one or more PRs that include changeset files.
2. The `release` job in `.github/workflows/release.yml` automatically creates or updates a
   **"chore: update changelog and release"** PR. This PR bumps affected package versions and updates CHANGELOGs.
3. Review the PR and optionally edit the changelog entries.
4. Merge the PR. `changesets/action` publishes the bumped packages to npm automatically
   with provenance attestation and creates GitHub Releases.

Only packages with pending changesets are versioned and published.

### Local release scripts

| Script                      | Purpose                                           |
| :-------------------------- | :------------------------------------------------ |
| `pnpm changeset`            | Add a changeset file (`changeset add`)            |
| `pnpm run publish:dry-run`  | Version, build, and simulate npm publish locally  |
| `pnpm run publish:snapshot` | Publish a `@next` snapshot (CI uses this)         |
| `pnpm run publish`          | Version, build, and publish to npm (CI uses this) |

Prefer publishing from CI so packages keep npm provenance (Sigstore). Local
`changeset publish` with `publishConfig.provenance: true` cannot mint attestations and
often fails with a misleading `E404` on `PUT`.

### Recovering a failed publish

If the automatic publish step in `release.yml` fails after the release PR is merged:

1. Confirm the failing package(s) have a trusted publisher configured on npmjs.com (see
   above) — npm rejects the publish outright if it's missing, rather than falling back
   to a token.
2. Re-run the failed **Create Release PR or Publish** job from **Actions**, or trigger
   **release** manually via **Run workflow** on `main`.
3. The job runs `pnpm run publish` (`node scripts/publish.mjs`, which strips `NPM_STAGE_TOKEN`, builds, and runs `publishWithStaging()`).
   `changeset publish` is idempotent and skips packages already published at the current version.

Use this only when versions on `main` are already bumped and you need to retry npm publish.
It does not create or update the release PR.

**Known upstream limitation:** publishing multiple scoped packages in a single
OIDC-authenticated run has an open, unresolved npm CLI bug causing intermittent `404`s
([npm/cli#8976](https://github.com/npm/cli/issues/8976)). If `pnpm run publish` or
`pnpm run publish:snapshot` fails with `404` on some packages, re-run the job. The scripts already
retry each failed package 3 times, so a package that fails in every run most likely has a missing or wrong
Trusted Publisher: check it first.

### Canary (`@next`) channel

The `snapshot` job in `release.yml` publishes affected packages under the dist-tag `next`
whenever `main` receives a push that changes `packages/` or root `package.json`. Version bumps use
Changesets calculated snapshots (for example `1.2.3-next-20260816123456`) via `pnpm run publish:snapshot`.

Snapshot publish is skipped when the push commit message contains `chore: version packages` or `chore: update changelog and release` (the release PR merge commit).
`scripts/publish-snapshot.mjs` also exits early when no changesets are pending: `changeset version`
fails with exit code 1 in that case (v3 behaviour) so that a no-op version step can never be
followed by a publish that tags already-released versions as `next`.

The snapshot publishes only `-next-` versions. `changeset version --snapshot` rewrites only the packages
with a pending changeset, so a real version that a failed release left unpublished stays in the publish
plan. The script leaves that version to the `release` job and logs a warning. Published as a snapshot, it
would sit under `next` with no git tag, and the `release` job would never move `latest` to it.

No manual action is needed. Consumers can install the latest canary via:

```sh
pnpm add @wolfstar/http-framework@next
```

---

## Version policy

- Each package has its own semver. Select only the packages you changed when running `pnpm changeset`.
- **Do not edit `package.json#version` by hand.** The release PR owns version bumps.
- Bump type is set explicitly in each changeset file added during development:
  - `patch` — bug fixes, dependency updates
  - `minor` — new features (backwards compatible)
  - `major` — breaking changes
