import { describe, it, expect, vi } from "vitest";
import { get } from "svelte/store";

vi.mock("$lib/services/file-lock.service", async (importOriginal) => ({
    ...(await importOriginal<object>()),
}));

import {
    lockFileAction,
    unlockFileAction,
    getUnlockedFile,
    forgetUnlockedFile,
    fileLockState,
} from "./file-lock.store";
import type { ProjectFile } from "$lib/stores/projects/projects.svelte";

const file = (name = "a.pdf"): ProjectFile => ({ name, content: "isi" } as ProjectFile);

describe("file-lock.store", () => {
    it("lock/unlock coordinates the session plaintext cache", async () => {
        // Real service functions run (crypto round-trip) via importOriginal.
        const locked = await fileLockState.lockFileAction("p1", file(), "123456");

        expect(locked.encrypted).toBe(true);
        expect(getUnlockedFile("p1", "a.pdf")).toBeNull();

        const unlocked = await fileLockState.unlockFileAction("p1", locked, "123456");
        expect(unlocked.content).toBe("isi");
        expect(getUnlockedFile("p1", "a.pdf")?.content).toBe("isi");

        forgetUnlockedFile("p1", "a.pdf");
        expect(getUnlockedFile("p1", "a.pdf")).toBeNull();
    });

    it("exposes the writable state for subscribers", () => {
        expect(fileLockState.state).toBeTruthy();
        expect(get(fileLockState.state)).toEqual({ unlocked: expect.any(Object) });
    });

    it("removePinAction decrypts and drops the lock metadata", async () => {
        const locked = await fileLockState.lockFileAction("p1", file("pin.pdf"), "123456");
        expect(locked.encrypted).toBe(true);

        const unlocked = await fileLockState.removePinAction("p1", locked, "123456");

        expect(unlocked.content).toBe("isi");
        expect(unlocked.encrypted).toBeFalsy();
        expect(unlocked.encryptedContent).toBeUndefined();
        expect(getUnlockedFile("p1", "pin.pdf")).toBeNull();
    });

    it("removePinAction rejects a wrong PIN", async () => {
        const locked = await fileLockState.lockFileAction("p1", file("wrong.pdf"), "123456");

        await expect(fileLockState.removePinAction("p1", locked, "000000")).rejects.toThrow();
    });
});
