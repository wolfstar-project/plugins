import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { runPublishWithRetry } from "./run-with-retry.mjs";

const rootDir = new URL("../", import.meta.url);
const workDir = "node_modules/.cache/publish-with-staging";

/**
 * `npm stage publish` of a package that does not exist yet makes npm register a public
 * `0.0.0-stage` placeholder (and a maintainer may have added a `0.0.0-bootstrap` one) so the
 * name can get a Trusted Publisher. A package whose only versions are such placeholders has
 * never had a real release.
 */
const PLACEHOLDER_VERSION = /^0\.0\.0-/;

/**
 * @typedef {{ kind: 'publish', name: string, version: string, access: string, tag: string } | { kind: 'tag-only', name: string, version: string }} Release
 */

/**
 * A package is new when the registry knows no version of it other than the placeholders.
 *
 * @param {readonly string[]} versions
 * @returns {boolean}
 */
export function isNewPackage(versions) {
  return versions.every((version) => PLACEHOLDER_VERSION.test(version));
}

/**
 * Splits a Changesets publish plan (chunks of releases, ordered by dependency) in two, keeping the
 * chunk order. The `tag-only` releases of private packages stay with the packages that publish
 * directly, and an optional `tag` replaces the dist-tag of every `publish` release.
 *
 * @param {Release[][]} plan
 * @param {ReadonlySet<string>} newPackages
 * @param {string} [tag]
 * @returns {{ staged: Release[][], direct: Release[][] }}
 */
export function splitPlan(plan, newPackages, tag) {
  const withTag = (/** @type {Release} */ release) =>
    tag && release.kind === "publish" ? { ...release, tag } : release;
  const keep = (/** @type {(release: Release) => boolean} */ filter) =>
    plan.map((chunk) => chunk.filter(filter).map(withTag)).filter((chunk) => chunk.length > 0);

  return {
    staged: keep((release) => release.kind === "publish" && newPackages.has(release.name)),
    direct: keep((release) => release.kind === "tag-only" || !newPackages.has(release.name)),
  };
}

/**
 * Builds a child-process environment without `NPM_STAGE_TOKEN` or `NODE_AUTH_TOKEN`, merging
 * `extra` only when explicitly requested (the one `--stage` invocation).
 *
 * @param {NodeJS.ProcessEnv} [extra]
 * @returns {NodeJS.ProcessEnv}
 */
function envWithoutTokens(extra) {
  const env = { ...process.env };
  delete env.NPM_STAGE_TOKEN;
  delete env.NODE_AUTH_TOKEN;
  return extra ? { ...env, ...extra } : env;
}

/**
 * Versions the registry has for a package, empty when it is not there at all.
 *
 * @param {string} name
 * @returns {string[]}
 */
function registryVersions(name) {
  const { status, stdout, stderr, error } = spawnSync("npm", ["view", name, "versions", "--json"], {
    cwd: rootDir,
    encoding: "utf8",
    shell: process.platform === "win32",
    env: envWithoutTokens(),
  });
  if (error) throw error;
  if (status === 0) {
    const versions = JSON.parse(stdout || "[]");
    return Array.isArray(versions) ? versions : [versions];
  }
  if (/E404|404 Not Found/.test(`${stdout}\n${stderr}`)) return [];
  throw new Error(`Could not read the versions of ${name} from the registry:\n${stderr || stdout}`);
}

/**
 * @param {string} command
 * @param {string[]} args
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {number}
 */
function runCommand(command, args, env) {
  const { status, error } = spawnSync(command, args, {
    cwd: rootDir,
    stdio: "inherit",
    shell: process.platform === "win32",
    env: envWithoutTokens(env),
  });
  if (error) throw error;
  return status ?? 1;
}

/**
 * @param {string} command
 * @param {string[]} args
 * @param {NodeJS.ProcessEnv} [env]
 * @returns {void}
 */
function runOrExit(command, args, env) {
  const status = runCommand(command, args, env);
  if (status !== 0) process.exit(status);
}

/**
 * Packs the releases of a plan into `dir`, so `changeset publish --from-pack-dir` can publish them.
 *
 * @param {Release[][]} plan
 * @param {string} dir
 * @returns {void}
 */
function packPlan(plan, dir) {
  const planFile = `${dir}.plan.json`;
  writeFileSync(new URL(planFile, rootDir), JSON.stringify({ version: 1, plan }, undefined, 2));
  runOrExit("changeset", ["pack", "--from-publish-plan", planFile, "--out-dir", dir]);
}

/**
 * Publishes the pending releases the way `changeset publish` does, except that a package with no
 * real release on npm yet is staged instead of published.
 *
 * A package that is not on npm cannot have a Trusted Publisher, so the OIDC token of the job cannot
 * publish it. Staging does not need 2FA and creates the package (with a public `0.0.0-stage`
 * placeholder); a maintainer then approves the staged version on npmjs.com, or configures the Trusted
 * Publisher and lets a later run publish it directly. A new package is staged with the token in
 * `NPM_STAGE_TOKEN` only, never with the one the other packages are published with (none: OIDC).
 *
 * @param {{ tag?: string, gitTag?: boolean, newPackages?: 'stage' | 'skip', build?: boolean }} [options] `newPackages`
 * `skip` leaves a new package out instead of staging it (what a `@next` snapshot does: it would pile up
 * one staged version per push). `build` runs `pnpm build` after stripping `NPM_STAGE_TOKEN`.
 * @returns {void}
 */
export function publishWithStaging({
  tag,
  gitTag = true,
  newPackages = "stage",
  build = false,
} = {}) {
  const token = process.env.NPM_STAGE_TOKEN;
  // Drop from process.env immediately so build scripts, non-staging steps, and child commands cannot read it.
  delete process.env.NPM_STAGE_TOKEN;

  if (build) {
    runOrExit("pnpm", ["build"]);
  }

  const planFile = `${workDir}/plan.json`;
  mkdirSync(new URL(workDir, rootDir), { recursive: true });
  try {
    runOrExit("changeset", ["publish-plan", "--output", planFile]);
    /** @type {Release[][]} */
    const plan = JSON.parse(readFileSync(new URL(planFile, rootDir), "utf8")).plan;

    const names = [
      ...new Set(
        plan
          .flat()
          .filter((release) => release.kind === "publish")
          .map((release) => release.name),
      ),
    ];
    const isNew = new Set(names.filter((name) => isNewPackage(registryVersions(name))));

    const publishArgs = [
      "publish",
      ...(tag ? ["--tag", tag] : []),
      ...(gitTag ? [] : ["--no-git-tag"]),
    ];
    if (isNew.size === 0) {
      runPublishWithRetry("changeset", publishArgs, { env: envWithoutTokens() });
      return;
    }

    const { staged, direct } = splitPlan(plan, isNew, tag);
    const newList = [...isNew].join(", ");
    let stageStatus = 0;

    if (newPackages === "skip") {
      console.log(`::notice::Skipping packages that have no release on npm yet: ${newList}`);
    } else if (!token) {
      console.log(
        `::warning::NPM_STAGE_TOKEN is not set, so these packages with no release on npm yet are not staged: ${newList}`,
      );
    } else {
      const dir = `${workDir}/staged`;
      packPlan(staged, dir);
      // Never tag a release nobody has approved yet.
      stageStatus = runCommand(
        "changeset",
        ["publish", "--from-pack-dir", dir, "--stage", "--no-git-tag"],
        { NODE_AUTH_TOKEN: token },
      );
    }

    const directReleases = direct.flat();
    if (directReleases.length > 0) {
      const dir = `${workDir}/direct`;
      packPlan(direct, dir);
      runPublishWithRetry(
        "changeset",
        ["publish", "--from-pack-dir", dir, ...(gitTag ? [] : ["--no-git-tag"])],
        {
          env: envWithoutTokens(),
        },
      );
    }
    if (stageStatus !== 0) process.exit(stageStatus);
  } finally {
    rmSync(new URL(workDir, rootDir), { recursive: true, force: true });
  }
}
