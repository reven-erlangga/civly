import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("@tauri-apps/api/core", () => ({
    invoke: vi.fn(async (cmd: string) => {
        if (cmd === "get_device_fingerprint") return "m1:m2:c1:s1:d1:AA:BB:CC:DD:EE:FF";
        return undefined;
    }),
}));

const fp = await import("./fingerprint.util");
const queue = await import("./queue.util");

describe("defaultGate (tier gating)", () => {
    beforeEach(() => {
        localStorage.clear();
        Object.defineProperty(global.navigator, "onLine", { value: true, configurable: true });
    });

    it("Basic/unset tier never syncs even when online with serverUrl", () => {
        expect(queue.defaultGate().canSyncOnline("http://s/graphql")).toBe(false);
    });

    it("explicit basic tier stays local-only", () => {
        localStorage.setItem("pref_license_tier", "basic");
        expect(queue.defaultGate().canSyncOnline("http://s/graphql")).toBe(false);
    });

    it("subscription tier syncs when online with serverUrl", () => {
        localStorage.setItem("pref_license_tier", "subscription");
        expect(queue.defaultGate().canSyncOnline("http://s/graphql")).toBe(true);
    });

    it("subscription tier holds queue when offline or serverUrl empty", () => {
        localStorage.setItem("pref_license_tier", "subscription");
        Object.defineProperty(global.navigator, "onLine", { value: false, configurable: true });
        expect(queue.defaultGate().canSyncOnline("http://s/graphql")).toBe(false);
        Object.defineProperty(global.navigator, "onLine", { value: true, configurable: true });
        expect(queue.defaultGate().canSyncOnline("")).toBe(false);
    });
});

describe("backoffMs (exponential retry)", () => {
    it("doubles per retry and caps at 60s", () => {
        expect(queue.backoffMs(0)).toBe(1000);
        expect(queue.backoffMs(1)).toBe(2000);
        expect(queue.backoffMs(2)).toBe(4000);
        expect(queue.backoffMs(10)).toBe(60_000);
        expect(queue.backoffMs(100)).toBe(60_000);
    });
});

describe("startSyncListener (auto reconnect, Test-Sync-3)", () => {
    let handler: (() => void) | null = null;
    const origAdd = window.addEventListener.bind(window);

    beforeEach(() => {
        handler = null;
        vi.spyOn(window, "addEventListener").mockImplementation(((type: string, cb: any) => {
            if (type === "online") handler = cb;
            return origAdd(type, cb);
        }) as any);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("registers online listener that drains with same gate", async () => {
        const gate = { canSyncOnline: vi.fn(() => false) };
        queue.startSyncListener(() => "http://s/graphql", gate);
        expect(handler).not.toBeNull();
        // Simulate reconnect: listener must call gate (drain path), no throw offline
        window.dispatchEvent(new Event("online"));
        await new Promise((r) => setTimeout(r, 10));
        expect(gate.canSyncOnline).toHaveBeenCalled();
    });
});

describe("getDeviceHeaders (6 fingerprint headers, PRD FR-3)", () => {
    it("sends all required headers + app version", async () => {
        const h = await fp.getDeviceHeaders();
        for (const k of ["X-Machine-UUID", "X-Motherboard-UUID", "X-CPU-ID", "X-System-UUID", "X-Disk-Serial", "X-MAC-Address", "X-App-Version"]) {
            expect(h[k], k).toBeTruthy();
        }
        expect(h["X-Machine-UUID"]).toBe("m1");
    });
});
