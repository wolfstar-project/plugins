import type { ApiRequest } from "@wolfstar/plugin-api";
import { createHash, timingSafeEqual } from "node:crypto";
import type { CommandDataAuth } from "./types.js";

/**
 * The outcome of authenticating a request: `"unauthenticated"` is a 401 (no usable credentials were sent) and
 * `"forbidden"` a 403 (credentials were sent and refused).
 */
export type AuthResult = "allowed" | "unauthenticated" | "forbidden";

export type Authorizer = (request: ApiRequest) => Promise<AuthResult>;

const BearerHeader = /^Bearer +(\S+)$/i;

function digest(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

/**
 * Turns the `auth` option into an {@link Authorizer}, or `null` when authentication is explicitly disabled.
 *
 * @throws {TypeError} When `auth` is missing, empty or of an unsupported type.
 */
export function resolveAuth(auth: CommandDataAuth | undefined): Authorizer | null {
  if (auth === false) return null;

  if (typeof auth === "function") {
    return async (request) => ((await auth(request)) ? "allowed" : "forbidden");
  }

  if (typeof auth === "string" && auth.trim() !== "") {
    // Both sides are hashed first so `timingSafeEqual` always compares equal-length buffers and the token's length
    // does not leak through the comparison.
    const expected = digest(auth.trim());

    return async (request) => {
      const match = BearerHeader.exec(request.headers.authorization ?? "");
      if (match === null) return "unauthenticated";
      return timingSafeEqual(digest(match[1]!), expected) ? "allowed" : "forbidden";
    };
  }

  throw new TypeError(
    "`@wolfstar/plugin-command-data` requires the `auth` option: pass a bearer token, a function that decides per " +
      "request, or `false` to explicitly disable authentication",
  );
}
