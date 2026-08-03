/**
 * Client-side encryption for file lock (offline-first).
 *
 * Design:
 * - Key is derived from a user PIN via PBKDF2 (SHA-256, 100k iterations).
 * - Files are encrypted with AES-GCM (256-bit) using a random per-file IV.
 * - Everything happens in the browser (Web Crypto), so it works offline and
 *   without a serial number / activation. The backend never sees plaintext.
 *
 * Envelope format (base64url):
 *   salt(16) | iv(12) | ciphertext+tag
 */

const ITERATIONS = 100_000;
const KEY_BITS = 256;
const SALT_BYTES = 16;
const IV_BYTES = 12;

/** Convert a PIN string to an ArrayBuffer (UTF-8). */
function toBytes(input: string): Uint8Array {
  return new TextEncoder().encode(input);
}

/** Derive a 256-bit AES-GCM key from a PIN + salt via PBKDF2. */
async function deriveKey(pin: string, salt: Uint8Array): Promise<CryptoKey> {
  const baseKey = await crypto.subtle.importKey(
    "raw",
    toBytes(pin),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations: ITERATIONS,
      hash: "SHA-256",
    },
    baseKey,
    { name: "AES-GCM", length: KEY_BITS },
    false,
    ["encrypt", "decrypt"],
  );
}

/** base64url encoder (URL-safe, no padding). */
function toB64Url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/** base64url decoder. */
function fromB64Url(s: string): Uint8Array {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
  const pad = b64.length % 4 === 0 ? "" : "=".repeat(4 - (b64.length % 4));
  const bin = atob(b64 + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

/** Concatenate Uint8Arrays. */
function concat(...arrays: Uint8Array[]): Uint8Array {
  const total = arrays.reduce((sum, a) => sum + a.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

/** Compute SHA-256 hex hash of a PIN (used for the existing pinFile gate). */
export async function hashPin(pin: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", toBytes(pin));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Encrypt plaintext with a PIN.
 * Returns an envelope string: salt | iv | ciphertext (base64url).
 */
export async function encryptWithPin(pin: string, plaintext: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const key = await deriveKey(pin, salt);
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    toBytes(plaintext),
  );
  return toB64Url(concat(salt, iv, new Uint8Array(ciphertext)));
}

/**
 * Decrypt an envelope string produced by `encryptWithPin`.
 * Throws when the PIN is wrong or the data was tampered with (GCM auth failure).
 */
export async function decryptWithPin(pin: string, envelope: string): Promise<string> {
  const raw = fromB64Url(envelope);
  if (raw.length < SALT_BYTES + IV_BYTES + 16) {
    throw new Error("Data terenkripsi tidak valid.");
  }
  const salt = raw.slice(0, SALT_BYTES);
  const iv = raw.slice(SALT_BYTES, SALT_BYTES + IV_BYTES);
  const ciphertext = raw.slice(SALT_BYTES + IV_BYTES);
  const key = await deriveKey(pin, salt);
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    ciphertext,
  );
  return new TextDecoder().decode(plaintext);
}

/** Validate a PIN (default: exactly 6 digits). */
export function isValidPin(pin: string): boolean {
  return /^\d{6}$/.test(pin);
}
