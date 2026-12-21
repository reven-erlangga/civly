import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockInvoke } = vi.hoisted(() => ({ mockInvoke: vi.fn() }));

vi.mock("@tauri-apps/api/core", () => ({
    invoke: (...args: unknown[]) => mockInvoke(...args),
}));

import {
    saveLocalOnly,
    getLocalPreference,
    getAllLocalPreferences,
    getLocalPreferencesByPrefix,
} from "./storage.util";

describe("storage.util (offline persistence)", () => {
    beforeEach(() => {
        mockInvoke.mockReset();
        localStorage.clear();
    });

    it("saveLocalOnly writes to localStorage and persists via set_preference", async () => {
        mockInvoke.mockResolvedValue(undefined);

        await saveLocalOnly("serverUrl", "http://localhost:8000");

        expect(localStorage.getItem("serverUrl")).toBe("http://localhost:8000");
        expect(mockInvoke).toHaveBeenCalledWith("set_preference", {
            key: "serverUrl",
            value: "http://localhost:8000",
        });
    });

    it("saveLocalOnly still persists via invoke when localStorage throws", async () => {
        mockInvoke.mockResolvedValue(undefined);
        vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
            throw new Error("quota exceeded");
        });

        await expect(saveLocalOnly("k", "v")).resolves.toBeUndefined();
        expect(mockInvoke).toHaveBeenCalledWith("set_preference", { key: "k", value: "v" });

        vi.restoreAllMocks();
    });

    it("saveLocalOnly does not throw when invoke fails (localStorage already saved)", async () => {
        mockInvoke.mockRejectedValue(new Error("not in tauri"));

        await expect(saveLocalOnly("k", "v")).resolves.toBeUndefined();
        expect(localStorage.getItem("k")).toBe("v");
    });

    it("getLocalPreference prefers the Tauri-backed value", async () => {
        mockInvoke.mockResolvedValue("from-tauri");
        localStorage.setItem("k", "from-local");

        await expect(getLocalPreference("k")).resolves.toBe("from-tauri");
    });

    it("getLocalPreference falls back to localStorage when invoke fails", async () => {
        mockInvoke.mockRejectedValue(new Error("no backend"));
        localStorage.setItem("k", "from-local");

        await expect(getLocalPreference("k")).resolves.toBe("from-local");
    });

    it("getLocalPreference returns null when both sources are empty", async () => {
        mockInvoke.mockResolvedValue(null);

        await expect(getLocalPreference("missing")).resolves.toBeNull();
    });

    it("getAllLocalPreferences returns {} when invoke fails (no crash offline)", async () => {
        mockInvoke.mockRejectedValue(new Error("no backend"));

        await expect(getAllLocalPreferences()).resolves.toEqual({});
    });

    it("getLocalPreferencesByPrefix only reads matching keys (metadata-safe boot)", async () => {
        mockInvoke.mockRejectedValue(new Error("no backend"));
        localStorage.setItem("pref_language", "id");
        localStorage.setItem("pref_font_size", "small");
        localStorage.setItem("docs_others", "[]");

        const prefs = await getLocalPreferencesByPrefix("pref_");
        expect(prefs).toEqual({ pref_language: "id", pref_font_size: "small" });
        expect(prefs.docs_others).toBeUndefined();
    });

    it("getLocalPreferencesByPrefix prefers Tauri response", async () => {
        mockInvoke.mockResolvedValue({ pref_language: "en" });
        localStorage.setItem("pref_language", "id");

        await expect(getLocalPreferencesByPrefix("pref_")).resolves.toEqual({ pref_language: "en" });
        expect(mockInvoke).toHaveBeenCalledWith("get_preferences_by_prefix", { prefix: "pref_" });
    });
});
