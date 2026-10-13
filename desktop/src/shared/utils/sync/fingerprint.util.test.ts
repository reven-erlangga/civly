import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockInvoke } = vi.hoisted(() => ({ mockInvoke: vi.fn() }));

vi.mock("@tauri-apps/api/core", () => ({
    invoke: (...args: unknown[]) => mockInvoke(...args),
}));

// Module-level fingerprint cache — fresh import per test via resetModules.
const importFingerprint = () => import("./fingerprint.util");

describe("fingerprint.util (device headers for sync)", () => {
    beforeEach(() => {
        mockInvoke.mockReset();
        vi.resetModules();
    });

    it("splits the fingerprint into all required device headers", async () => {
        mockInvoke.mockResolvedValue(
            "machine-uuid:board-uuid:cpu-id:system-uuid:disk-serial:aa:bb:cc"
        );
        const { getDeviceHeaders } = await importFingerprint();

        const headers = await getDeviceHeaders();

        expect(headers).toEqual({
            "X-Machine-UUID": "machine-uuid",
            "X-Motherboard-UUID": "board-uuid",
            "X-CPU-ID": "cpu-id",
            "X-System-UUID": "system-uuid",
            "X-Disk-Serial": "disk-serial",
            "X-MAC-Address": "aa",
            "X-App-Version": "1.0.0",
        });
    });

    it("falls back to placeholder header values for a short fingerprint", async () => {
        mockInvoke.mockResolvedValue("machine-uuid:board-uuid");
        const { getDeviceHeaders } = await importFingerprint();

        const headers = await getDeviceHeaders();

        expect(headers["X-Machine-UUID"]).toBe("machine-uuid");
        expect(headers["X-CPU-ID"]).toBe("unknown-cpu-id");
        expect(headers["X-Disk-Serial"]).toBe("unknown-disk-serial");
        expect(headers["X-MAC-Address"]).toBe("00:00:00:00:00:00");
    });

    it("uses the web fallback fingerprint when invoke fails (browser/e2e)", async () => {
        mockInvoke.mockRejectedValue(new Error("not in tauri"));
        const { getDeviceFingerprint, getDeviceHeaders } = await importFingerprint();

        await expect(getDeviceFingerprint()).resolves.toBe(
            "web-machine-uuid:web-motherboard-uuid:web-cpu-id"
        );
        await expect(getDeviceHeaders()).resolves.toMatchObject({
            "X-Machine-UUID": "web-machine-uuid",
            "X-Motherboard-UUID": "web-motherboard-uuid",
            "X-CPU-ID": "web-cpu-id",
        });
    });

    it("caches the fingerprint so invoke runs only once", async () => {
        mockInvoke.mockResolvedValue("machine-uuid:board-uuid:cpu-id");
        const { getDeviceFingerprint } = await importFingerprint();

        await getDeviceFingerprint();
        await getDeviceFingerprint();
        await getDeviceFingerprint();

        expect(mockInvoke).toHaveBeenCalledTimes(1);
    });
});
