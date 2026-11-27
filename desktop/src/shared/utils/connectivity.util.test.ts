import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Mock uiState before importing the module under test
const setBackendConnected = vi.fn();
vi.mock("$lib/stores/ui/ui.svelte", () => ({
    uiState: {
        serverUrl: "",
        isBackendConnected: false,
        setBackendConnected,
    },
}));

const { pingBackend, refreshBackendConnection } = await import("./connectivity.util");

describe("connectivity.util", () => {
    beforeEach(() => {
        setBackendConnected.mockClear();
        vi.restoreAllMocks();
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    describe("pingBackend", () => {
        it("returns true when the backend responds ok", async () => {
            vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
            const result = await pingBackend("http://localhost:8080/graphql");
            expect(result).toBe(true);
        });

        it("returns false when the backend responds not ok", async () => {
            vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));
            const result = await pingBackend("http://localhost:8080/graphql");
            expect(result).toBe(false);
        });

        it("returns false when fetch rejects", async () => {
            vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));
            const result = await pingBackend("http://localhost:8080/graphql");
            expect(result).toBe(false);
        });

        it("returns false for an invalid server URL", async () => {
            const result = await pingBackend("");
            expect(result).toBe(false);
        });

        it("pings the /api/health endpoint on the server origin", async () => {
            const fetchMock = vi.fn().mockResolvedValue({ ok: true });
            vi.stubGlobal("fetch", fetchMock);
            await pingBackend("http://localhost:8080/some/path/graphql");
            expect(fetchMock).toHaveBeenCalledWith(
                "http://localhost:8080/api/health",
                expect.objectContaining({ method: "GET" }),
            );
        });
    });

    describe("refreshBackendConnection", () => {
        it("sets isBackendConnected = false when no server URL is configured", async () => {
            const { uiState } = await import("$lib/stores/ui/ui.svelte");
            (uiState as any).serverUrl = "";
            const result = await refreshBackendConnection();
            expect(result).toBe(false);
            expect(setBackendConnected).toHaveBeenCalledWith(false);
        });

        it("sets isBackendConnected = false when offline", async () => {
            const { uiState } = await import("$lib/stores/ui/ui.svelte");
            (uiState as any).serverUrl = "http://localhost:8080/graphql";
            vi.stubGlobal("navigator", { onLine: false });
            const result = await refreshBackendConnection();
            expect(result).toBe(false);
            expect(setBackendConnected).toHaveBeenCalledWith(false);
        });

        it("pings and sets isBackendConnected = true when online + backend ok", async () => {
            const { uiState } = await import("$lib/stores/ui/ui.svelte");
            (uiState as any).serverUrl = "http://localhost:8080/graphql";
            vi.stubGlobal("navigator", { onLine: true });
            vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
            const result = await refreshBackendConnection();
            expect(result).toBe(true);
            expect(setBackendConnected).toHaveBeenCalledWith(true);
        });
    });
});
