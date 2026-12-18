import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import semver from "semver";

/**
 * Guards against a plugin publishing a peer range that excludes the current release of another plugin of this
 * workspace: `plugin-command-data@0.1.0` was staged with `@wolfstar/plugin-api: ^4.0.0` while `plugin-api` was at
 * 5.0.0. The package builds and tests against the workspace version, so only that version is known to work.
 */

const packagesDirectory = fileURLToPath(new URL("../packages/", import.meta.url));

interface Manifest {
  name: string;
  version: string;
  private?: boolean;
  peerDependencies?: Record<string, string>;
}

const manifests = readdirSync(packagesDirectory, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map(
    (entry) =>
      JSON.parse(
        readFileSync(`${packagesDirectory}${entry.name}/package.json`, "utf8"),
      ) as Manifest,
  );

const versions = new Map(manifests.map((manifest) => [manifest.name, manifest.version]));

const workspacePeers = manifests
  .filter((manifest) => !manifest.private)
  .flatMap((manifest) =>
    Object.entries(manifest.peerDependencies ?? {}).flatMap(([peer, range]) => {
      const version = versions.get(peer);
      return version === undefined ? [] : [{ name: manifest.name, peer, range, version }];
    }),
  );

describe("peer ranges on workspace packages", () => {
  test("at least one package declares a workspace package as a peer", () => {
    expect(workspacePeers.length).toBeGreaterThan(0);
  });

  test.each(workspacePeers)(
    "$name accepts the workspace version of $peer",
    ({ name, peer, range, version }) => {
      expect(
        semver.satisfies(version, range),
        `${name} has peerDependencies["${peer}"] = "${range}", which excludes ${version}, the version in this ` +
          `workspace. Set the range to "^${semver.major(version)}.0.0" and add a patch changeset.`,
      ).toBe(true);
    },
  );
});
