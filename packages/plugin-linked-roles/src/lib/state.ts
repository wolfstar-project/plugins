import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export type StateFailure = "missing" | "malformed" | "mismatch" | "forged" | "expired" | "replayed";

export type StateResult = { ok: true } | { ok: false; reason: StateFailure };

// Bounds the memory a client can make the replay protection hold by starting verifications in a loop.
const MAX_CONSUMED = 10_000;

function sign(secret: string, payload: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

/**
 * Issues and verifies the OAuth2 `state`: `<nonce>.<issued at>.<signature>`, signed with HMAC-SHA256 so the callback
 * can tell a state it issued from a forged one without storing anything.
 *
 * @remarks
 * The state is also kept in a cookie, so only the browser that started the flow can finish it. A verified state is
 * remembered until it would expire, so it cannot be used twice on this process.
 */
export class StateSigner {
  readonly #secret: string;
  readonly #ttl: number;
  readonly #consumed = new Map<string, number>();

  /**
   * @param secret The key the states are signed with.
   * @param ttl How long a state is valid for, in milliseconds.
   */
  public constructor(secret: string, ttl: number) {
    this.#secret = secret;
    this.#ttl = ttl;
  }

  public create(now = Date.now()): string {
    const payload = `${randomBytes(16).toString("base64url")}.${now}`;
    return `${payload}.${sign(this.#secret, payload)}`;
  }

  /**
   * Checks the `state` of the callback against the one in the cookie, and consumes it when valid.
   */
  public verify(
    state: string | null | undefined,
    cookie: string | null | undefined,
    now = Date.now(),
  ): StateResult {
    if (!state || !cookie) return { ok: false, reason: "missing" };
    if (!safeEqual(state, cookie)) return { ok: false, reason: "mismatch" };

    const parts = state.split(".");
    if (parts.length !== 3) return { ok: false, reason: "malformed" };

    const [nonce, issuedAt, signature] = parts as [string, string, string];
    if (!safeEqual(signature, sign(this.#secret, `${nonce}.${issuedAt}`))) {
      return { ok: false, reason: "forged" };
    }

    const issued = Number(issuedAt);
    if (!Number.isSafeInteger(issued)) return { ok: false, reason: "malformed" };

    const age = now - issued;
    if (age < 0 || age > this.#ttl) return { ok: false, reason: "expired" };

    this.#prune(now);
    if (this.#consumed.has(nonce)) return { ok: false, reason: "replayed" };
    this.#consumed.set(nonce, issued + this.#ttl);

    return { ok: true };
  }

  /**
   * Every entry lives for the same TTL, so the map is ordered by expiry: pruning stops at the first live entry, and
   * the oldest entries make room when the map is full.
   */
  #prune(now: number): void {
    for (const [nonce, expiresAt] of this.#consumed) {
      if (expiresAt >= now && this.#consumed.size < MAX_CONSUMED) break;
      this.#consumed.delete(nonce);
    }
  }
}
