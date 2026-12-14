const encoder = new TextEncoder();

/**
 * The headers of a delivery, shared by the sender and the receiver.
 */
export const httpHeaders = {
  signature: "x-wolfstar-signature",
  timestamp: "x-wolfstar-timestamp",
  eventId: "x-wolfstar-event-id",
  attempt: "x-wolfstar-attempt",
} as const;

function importKey(
  secret: string,
  usage: "sign" | "verify",
): ReturnType<typeof crypto.subtle.importKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    [usage],
  );
}

function signedData(timestamp: string, id: string, body: string): Uint8Array<ArrayBuffer> {
  return new Uint8Array(encoder.encode(`${timestamp}.${id}.${body}`));
}

function toHex(bytes: Uint8Array): string {
  let hex = "";
  for (const byte of bytes) hex += byte.toString(16).padStart(2, "0");
  return hex;
}

function fromHex(hex: string): Uint8Array<ArrayBuffer> | null {
  if (hex.length === 0 || hex.length % 2 !== 0 || !/^[\da-f]+$/i.test(hex)) return null;
  const bytes = new Uint8Array(hex.length / 2);
  for (let index = 0; index < bytes.length; index++) {
    bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  }
  return bytes;
}

/**
 * Signs a delivery with HMAC-SHA256 over `${timestamp}.${id}.${body}`.
 *
 * @returns The signature, as lowercase hexadecimal.
 */
export async function signDelivery(
  secret: string,
  timestamp: string,
  id: string,
  body: string,
): Promise<string> {
  const key = await importKey(secret, "sign");
  const signature = await crypto.subtle.sign("HMAC", key, signedData(timestamp, id, body));
  return toHex(new Uint8Array(signature));
}

/**
 * Checks the signature of a delivery. The comparison runs in constant time (`crypto.subtle.verify`).
 */
export async function verifyDelivery(
  secret: string,
  timestamp: string,
  id: string,
  body: string,
  signature: string,
): Promise<boolean> {
  const bytes = fromHex(signature);
  if (bytes === null) return false;
  const key = await importKey(secret, "verify");
  return crypto.subtle.verify("HMAC", key, bytes, signedData(timestamp, id, body));
}
