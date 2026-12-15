import type { IncomingMessage } from "node:http";

/**
 * The cookie that binds the `state` of the flow to the browser that started it.
 */
export const STATE_COOKIE = "linked_roles_state";

export function readCookie(request: IncomingMessage, name: string): string | null {
  const header = request.headers.cookie;
  if (typeof header !== "string") return null;

  for (const pair of header.split(";")) {
    const index = pair.indexOf("=");
    if (index === -1 || pair.slice(0, index).trim() !== name) continue;
    return pair.slice(index + 1).trim();
  }

  return null;
}

/**
 * `SameSite=Lax` still sends the cookie on the top-level redirect back from Discord, and nothing else cross-site.
 * `Secure` follows the scheme of the public URL.
 */
export function stateCookie(value: string, maxAgeSeconds: number, secure: boolean): string {
  return `${STATE_COOKIE}=${value}; Max-Age=${maxAgeSeconds}; Path=/; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
}
