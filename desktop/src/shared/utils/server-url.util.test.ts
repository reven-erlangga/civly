import { describe, it, expect, vi } from "vitest";

vi.mock("$lib/stores/ui/ui.svelte", () => ({
    uiState: { serverUrl: "", setBackendConnected: vi.fn() },
}));

const { resolveServerUrl } = await import("./server-url.util");

describe("resolveServerUrl", () => {
    it("returns the configured server URL when set", async () => {
        const { uiState } = await import("$lib/stores/ui/ui.svelte");
        (uiState as any).serverUrl = "http://my-server:8080/graphql";
        expect(resolveServerUrl()).toBe("http://my-server:8080/graphql");
    });

    it("falls back to the local dev URL when not set", async () => {
        const { uiState } = await import("$lib/stores/ui/ui.svelte");
        (uiState as any).serverUrl = "";
        expect(resolveServerUrl()).toBe("http://127.0.0.1:8080/graphql");
    });

    it("throws when strict and no URL configured", async () => {
        const { uiState } = await import("$lib/stores/ui/ui.svelte");
        (uiState as any).serverUrl = "";
        expect(() => resolveServerUrl({ strict: true })).toThrow();
    });
});
