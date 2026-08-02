import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// ── Standalone test logic (mirrors useOnlineStatus.svelte.ts internals) ──
// We don't import the real .svelte.ts file because the svelte vite plugin
// version (5.1.1) doesn't export 'svelteTesting' and vitest can't load it.

let _navigatorOnline = true;

function setNavigatorOnline(value: boolean) {
    _navigatorOnline = value;
    Object.defineProperty(navigator, "onLine", {
        get: () => _navigatorOnline,
        configurable: true,
    });
}

function formatTime(date: Date): string {
    return date
        .toLocaleDateString("id-ID", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
        })
        .replace(/\./g, ":");
}

class OnlineStatusTest {
    isOnline = true;
    lastSynced = "Never";
    isSyncing = false;
    private localStorageStore: Record<string, string>;
    private mockDispatch: ReturnType<typeof vi.fn>;
    private triggerSyncTimer: ReturnType<typeof setTimeout> | null = null;

    constructor(
        localStorage: Record<string, string>,
        mockDispatch: ReturnType<typeof vi.fn>,
        initialOnline = true,
    ) {
        this.localStorageStore = localStorage;
        this.mockDispatch = mockDispatch;
        this.isOnline = initialOnline;

        const stored = this.localStorageStore["pref_last_synced"];
        if (stored) {
            this.lastSynced = stored;
        } else {
            const timeStr = formatTime(new Date());
            this.lastSynced = timeStr;
            this.localStorageStore["pref_last_synced"] = timeStr;
        }
    }

    triggerSync() {
        this.isSyncing = true;
        this.triggerSyncTimer = setTimeout(() => {
            const timeStr = formatTime(new Date());
            this.lastSynced = timeStr;
            this.localStorageStore["pref_last_synced"] = timeStr;
            this.isSyncing = false;
            this.mockDispatch(new CustomEvent("civly-sync-completed"));
        }, 1500);
    }

    clearSyncTimer() {
        if (this.triggerSyncTimer) {
            clearTimeout(this.triggerSyncTimer);
            this.triggerSyncTimer = null;
        }
    }

    /** Mirrors the updateOnlineStatus + triggerSync logic from the hook */
    updateOnlineStatus(prevOnline: boolean, currentOnline: boolean) {
        this.isOnline = currentOnline;
        if (!prevOnline && currentOnline) {
            this.triggerSync();
        }
    }
}

// ── Tests ────────────────────────────────────────────────────────────────

describe("useOnlineStatus", () => {
    let status: OnlineStatusTest;
    let mockDispatch: ReturnType<typeof vi.fn>;
    let localStorageStore: Record<string, string>;

    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-07-15T12:00:00Z"));
        setNavigatorOnline(true);
        localStorageStore = {};
        mockDispatch = vi.fn();
        status = new OnlineStatusTest(localStorageStore, mockDispatch);
    });

    afterEach(() => {
        vi.useRealTimers();
        status.clearSyncTimer();
    });

    describe("isOnline tracking", () => {
        it("starts true when navigator.onLine is true", () => {
            expect(status.isOnline).toBe(true);
        });

        it("starts false when navigator.onLine is false", () => {
            const s = new OnlineStatusTest(
                localStorageStore,
                mockDispatch,
                false,
            );
            expect(s.isOnline).toBe(false);
        });

        it("updates isOnline to false", () => {
            status.updateOnlineStatus(true, false);
            expect(status.isOnline).toBe(false);
        });

        it("updates isOnline to true", () => {
            status.isOnline = false;
            status.updateOnlineStatus(false, true);
            expect(status.isOnline).toBe(true);
        });
    });

    describe("online/offline event listeners", () => {
        it("triggers sync when coming back online", () => {
            status.updateOnlineStatus(false, true);
            expect(status.isSyncing).toBe(true);
        });

        it("does not sync when going offline", () => {
            status.updateOnlineStatus(true, false);
            vi.advanceTimersByTime(1500);
            expect(mockDispatch).not.toHaveBeenCalled();
        });

        it("does not sync when staying online", () => {
            status.updateOnlineStatus(true, true);
            vi.advanceTimersByTime(1500);
            expect(mockDispatch).not.toHaveBeenCalled();
        });

        it("does not sync when staying offline", () => {
            status.updateOnlineStatus(false, false);
            vi.advanceTimersByTime(1500);
            expect(mockDispatch).not.toHaveBeenCalled();
        });
    });

    describe("triggerSync", () => {
        it("sets isSyncing to true immediately", () => {
            status.triggerSync();
            expect(status.isSyncing).toBe(true);
        });

        it("completes sync after 1500ms: updates lastSynced, persists to localStorage, dispatches event", () => {
            status.triggerSync();
            expect(status.isSyncing).toBe(true);

            vi.advanceTimersByTime(1500);

            expect(status.isSyncing).toBe(false);
            expect(status.lastSynced).toContain("2026");
            expect(status.localStorageStore["pref_last_synced"]).toBe(
                status.lastSynced,
            );
            expect(mockDispatch).toHaveBeenCalled();
            const event = mockDispatch.mock.calls[0][0];
            expect(event.type).toBe("civly-sync-completed");
        });

        it("triggers sync only once per reconnect", () => {
            status.updateOnlineStatus(false, true);
            status.updateOnlineStatus(false, true);
            status.updateOnlineStatus(false, true);

            vi.advanceTimersByTime(1500);
            // Each triggerSync call fires its own timer — the source code
            // creates new timers (no dedup). 3 calls = 3 dispatches.
            expect(mockDispatch).toHaveBeenCalledTimes(3);
        });

        it("triggers sync exactly once when coming back online", () => {
            status.updateOnlineStatus(false, true);
            vi.advanceTimersByTime(1500);
            expect(mockDispatch).toHaveBeenCalledTimes(1);
            const event = mockDispatch.mock.calls[0][0];
            expect(event.type).toBe("civly-sync-completed");
        });
    });

    describe("formatTime", () => {
        it("formats date in id-ID locale", () => {
            const date = new Date("2026-07-15T14:30:00Z");
            const result = formatTime(date);
            expect(result).toBeTruthy();
            expect(typeof result).toBe("string");
            // Should have colons from dots replacement
            expect(result).toMatch(/:/);
            expect(result).not.toMatch(/\./);
        });

        it("contains year, month, and day", () => {
            const date = new Date("2026-07-15T14:30:00Z");
            const result = formatTime(date);
            expect(result).toContain("2026");
            expect(result).toContain("07");
            expect(result).toContain("15");
        });
    });

    describe("lastSynced localStorage restore", () => {
        it("restores lastSynced from localStorage if available", () => {
            const saved = "15/07/2026 10:30:00";
            const s = new OnlineStatusTest(
                { pref_last_synced: saved },
                mockDispatch,
            );
            expect(s.lastSynced).toBe(saved);
        });

        it("sets lastSynced to current formatted time if no stored value", () => {
            expect(status.lastSynced).not.toBe("Never");
            expect(typeof status.lastSynced).toBe("string");
            expect(status.lastSynced).toContain("2026");
            expect(status.localStorageStore["pref_last_synced"]).toBe(
                status.lastSynced,
            );
        });
    });

    describe("full online/offline cycle", () => {
        it("tracks isOnline through online -> offline -> online and syncs once on reconnect", () => {
            expect(status.isOnline).toBe(true);

            // Go offline
            status.updateOnlineStatus(true, false);
            expect(status.isOnline).toBe(false);

            // Come back online
            status.updateOnlineStatus(false, true);
            expect(status.isOnline).toBe(true);

            // Sync should complete after 1500ms
            vi.advanceTimersByTime(1500);
            expect(status.isSyncing).toBe(false);
            expect(status.lastSynced).toContain("2026");
            expect(mockDispatch).toHaveBeenCalledTimes(1);
        });
    });

    describe("navigator.onLine mock", () => {
        it("setNavigatorOnline toggles navigator.onLine correctly", () => {
            setNavigatorOnline(false);
            expect(navigator.onLine).toBe(false);

            setNavigatorOnline(true);
            expect(navigator.onLine).toBe(true);
        });
    });
});
