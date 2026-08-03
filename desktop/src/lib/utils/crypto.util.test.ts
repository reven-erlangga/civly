import { describe, it, expect, vi } from "vitest";
import {
  encryptWithPin,
  decryptWithPin,
  hashPin,
  isValidPin,
} from "./crypto.util";

describe("crypto.util (offline-first client encryption)", () => {
  it("validates 6-digit PINs", () => {
    expect(isValidPin("123456")).toBe(true);
    expect(isValidPin("12345")).toBe(false);
    expect(isValidPin("12345a")).toBe(false);
    expect(isValidPin("000000")).toBe(true);
    expect(isValidPin("123")).toBe(false);
  });

  it("encrypt/decrypt round-trips with the correct PIN", async () => {
    const plaintext = "Sensitive procurement document content";
    const envelope = await encryptWithPin("654321", plaintext);
    expect(envelope).not.toContain("Sensitive");
    expect(envelope).not.toContain("procurement");
    const decrypted = await decryptWithPin("654321", envelope);
    expect(decrypted).toBe(plaintext);
  });

  it("produces a different ciphertext for the same plaintext (random IV)", async () => {
    const a = await encryptWithPin("123456", "hello");
    const b = await encryptWithPin("123456", "hello");
    expect(a).not.toBe(b);
  });

  it("fails to decrypt with the wrong PIN", async () => {
    const envelope = await encryptWithPin("111111", "secret");
    await expect(decryptWithPin("222222", envelope)).rejects.toThrow();
  });

  it("hashes a PIN deterministically", async () => {
    const h1 = await hashPin("123456");
    const h2 = await hashPin("123456");
    expect(h1).toBe(h2);
    expect(h1).toHaveLength(64); // sha-256 hex
  });
});

describe("crypto.util environment", () => {
  it("uses Web Crypto (available in test env)", () => {
    expect(typeof crypto.subtle.encrypt).toBe("function");
  });
});
