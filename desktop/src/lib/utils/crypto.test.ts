import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock storage util used by file-lock.service
const storage = vi.hoisted(() => ({ save: vi.fn(), get: vi.fn() }));
vi.mock("@shared/utils/sync.util", () => ({
    saveLocalOnly: (k: string, v: string) => storage.save(k, v),
    getLocalPreference: (k: string) => storage.get(k),
}));

import { encryptWithPin, decryptWithPin, hashPin, isValidPin } from "./crypto.util";
import { lockFile, unlockFile, isFileLocked } from "../services/file-lock.service";

describe("crypto.util", () => {
    it("encrypts and decrypts roundtrip", async () => {
        const envelope = await encryptWithPin("123456", "rahasia");
        expect(envelope).not.toContain("rahasia");
        expect(await decryptWithPin("123456", envelope)).toBe("rahasia");
    });

    it("throws on wrong PIN", async () => {
        const envelope = await encryptWithPin("123456", "data");
        await expect(decryptWithPin("000000", envelope)).rejects.toThrow();
    });

    it("throws on malformed envelope", async () => {
        await expect(decryptWithPin("123456", "too-short")).rejects.toThrow();
    });

    it("hashPin produces a 64-char hex", async () => {
        const h = await hashPin("123456");
        expect(h).toMatch(/^[0-9a-f]{64}$/);
    });

    it("isValidPin validates 6 digits", () => {
        expect(isValidPin("123456")).toBe(true);
        expect(isValidPin("12345")).toBe(false);
        expect(isValidPin("abcdef")).toBe(false);
    });
});

describe("file-lock.service", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        storage.get.mockResolvedValue(undefined);
    });

    it("lockFile encrypts content and clears plaintext", async () => {
        const file: any = { id: "1", name: "doc.txt", content: "secret", ocrText: "ocr" };
        const locked = await lockFile("proj", file, "123456");
        expect(locked.encrypted).toBe(true);
        expect(locked.content).toBeUndefined();
        expect(locked.encryptedContent).toBeTruthy();
        expect(storage.save).toHaveBeenCalled();
    });

    it("unlockFile decrypts content", async () => {
        const file: any = { id: "1", name: "doc.txt", content: "secret" };
        const locked = await lockFile("proj", file, "123456");
        const unlocked = await unlockFile("proj", locked, "123456");
        expect(unlocked.content).toBe("secret");
    });

    it("unlockFile falls back to persisted blob when no in-memory envelope", async () => {
        const file: any = { id: "1", name: "doc.txt", content: "secret" };
        const locked = await lockFile("proj", file, "123456");
        // Simulate reload: only blob persisted, file has no envelope
        const persisted = storage.save.mock.calls[0][1];
        storage.get.mockResolvedValue(persisted);
        const reloaded: any = { id: "1", name: "doc.txt" };
        const unlocked = await unlockFile("proj", reloaded, "123456");
        expect(unlocked.content).toBe("secret");
    });

    it("isFileLocked detects encrypted files", () => {
        expect(isFileLocked({ encrypted: true } as any)).toBe(true);
        expect(isFileLocked({ encryptedContent: "x" } as any)).toBe(true);
        expect(isFileLocked({ id: "1" } as any)).toBe(false);
    });
});
