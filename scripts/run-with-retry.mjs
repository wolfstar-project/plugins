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
 * A release that needs a failed one waits for it, without using up its own attempts. Releases that do
 * not need it still publish.
 *
 * @template {{ name: string }} T
 * @param {readonly T[]} releases ordered by dependency
 * @param {(release: T) => boolean} publish whether the release was published
 * @param {{ dependencies: ReadonlyMap<string, ReadonlySet<string>>, attempts?: number, delayMs?: number }} options
 * @returns {{ failed: T[], held: T[] }} what was not published: `failed` used every attempt, `held` was never tried
 */
export function publishWithRetry(
  releases,
  publish,
  { dependencies, attempts = 3, delayMs = 20_000 },
) {
  /** @type {Map<string, number>} */
  const failures = new Map();
  const failuresOf = (/** @type {T} */ release) => failures.get(release.name) ?? 0;

  let pending = [...releases];
  for (;;) {
    const unpublished = new Set();
    pending = pending.filter((release) => {
      const isHeld = [...(dependencies.get(release.name) ?? [])].some((name) =>
        unpublished.has(name),
      );
      if (!isHeld && failuresOf(release) < attempts) {
        if (publish(release)) return false;
        failures.set(release.name, failuresOf(release) + 1);
      }
      unpublished.add(release.name);
      return true;
    });

    const failed = pending.filter((release) => failuresOf(release) > 0);
    const retryable = failed.filter((release) => failuresOf(release) < attempts);
    if (retryable.length === 0) {
      return { failed, held: pending.filter((release) => failuresOf(release) === 0) };
    }
    console.log(
      `Retrying in ${delayMs}ms: ${retryable.map((release) => `${release.name} (attempt ${failuresOf(release) + 1}/${attempts})`).join(", ")}`,
    );
    sleepSync(delayMs);
  }
}
