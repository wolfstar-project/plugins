function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

/**
 * Publishes releases one at a time, and retries only those that failed.
 *
 * npm intermittently answers an OIDC publish with a 404, so a failure is worth another attempt. A
 * release that succeeded must not be attempted again: the registry takes about a minute to list a
 * new version, and until then a second publish of it fails with a 409. One `publish` call per
 * release makes each outcome known without asking the registry.
 *
 * A release that needs a failed one waits for it. Releases that do not need it still publish.
 *
 * @template {{ name: string }} T
 * @param {readonly T[]} releases ordered by dependency
 * @param {(release: T) => boolean} publish whether the release was published
 * @param {{ dependencies: ReadonlyMap<string, ReadonlySet<string>>, attempts?: number, delayMs?: number }} options
 * @returns {T[]} the releases that were not published
 */
export function publishWithRetry(
  releases,
  publish,
  { dependencies, attempts = 3, delayMs = 20_000 },
) {
  let pending = [...releases];
  for (let attempt = 1; attempt <= attempts && pending.length > 0; attempt++) {
    if (attempt > 1) {
      const names = pending.map((release) => release.name).join(", ");
      console.log(`Retrying in ${delayMs}ms (attempt ${attempt}/${attempts}): ${names}`);
      sleepSync(delayMs);
    }

    const unpublished = new Set();
    pending = pending.filter((release) => {
      const required = dependencies.get(release.name) ?? new Set();
      const isBlocked = [...required].some((name) => unpublished.has(name));
      if (!isBlocked && publish(release)) return false;
      unpublished.add(release.name);
      return true;
    });
  }
  return pending;
}
