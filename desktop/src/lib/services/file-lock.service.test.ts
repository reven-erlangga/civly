import { describe, it, expect, vi, beforeEach } from "vitest";

// In-memory offline storage double (the service persists ciphertext blobs).
const store = new Map<string, string>();
vi.mock("@shared/utils/sync.util", () => ({
    saveLocalOnly: vi.fn(async (key: string, value: string) => {
        store.set(key, value);
    }),
    getLocalPreference: vi.fn(async (key: string) => store.get(key) ?? null),
}));

import { lockFile, unlockFile, isFileLocked } from "./file-lock.service";
import type { ProjectFile } from "$lib/stores/projects/projects.svelte";

const file = (overrides: Partial<ProjectFile> = {}): ProjectFile => ({
    name: "report.pdf",
    content: "rahasia",
    ...overrides,
} as ProjectFile);

describe("file-lock.service (PIN encryption, offline-first)", () => {
    beforeEach(() => {
        store.clear();
    });

    it("lockFile encrypts content, clears plaintext, and persists the blob", async () => {
        const locked = await lockFile("p1", file(), "123456");

        expect(locked.encrypted).toBe(true);
        expect(locked.content).toBeUndefined();
        expect(locked.encryptedContent).toBeTruthy();
        expect(locked.encryptedContent).not.toContain("rahasia");

        const raw = store.get("encrypted_blob_p1::report.pdf")!;
        expect(JSON.parse(raw).pinHash).toBeTruthy();
        expect(JSON.parse(raw).encryptedContent).toBe(locked.encryptedContent);
    });

    it("unlockFile with the correct PIN restores the plaintext", async () => {
        const locked = await lockFile("p1", file({ ocrText: "teks ocr" }), "123456");

        const unlocked = await unlockFile("p1", locked, "123456");

        expect(unlocked.content).toBe("rahasia");
        expect(unlocked.ocrText).toBe("teks ocr");
        // Envelope kept so the object stays encrypted when persisted elsewhere.
        expect(unlocked.encryptedContent).toBeTruthy();
    });

    it("unlockFile with the wrong PIN throws", async () => {
        const locked = await lockFile("p1", file(), "123456");

        await expect(unlockFile("p1", locked, "654321")).rejects.toThrow("PIN salah.");
    });

    it("isFileLocked detects locked files", async () => {
        expect(isFileLocked(file())).toBe(false);
        const locked = await lockFile("p1", file(), "123456");
        expect(isFileLocked(locked)).toBe(true);
    });
});
