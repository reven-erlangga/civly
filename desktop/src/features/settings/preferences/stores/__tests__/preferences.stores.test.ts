import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";
import {
    preferencesStore,
    userPreferences,
    preferencesLoading,
} from "../preferences.stores";

describe("preferencesStore", () => {
    beforeEach(() => {
        preferencesStore.reset();
    });

    it("initializes with default state", () => {
        const state = get(preferencesStore);
        expect(state.preferences).toEqual({
            language: "id",
            theme: "system",
            fontSize: "medium",
            notifications: true,
        });
        expect(state.isLoading).toBe(false);
        expect(state.error).toBeNull();
    });

    it("setPreferences updates the preferences", () => {
        const newPrefs = {
            language: "en" as const,
            theme: "dark" as const,
            fontSize: "large" as const,
            notifications: false,
        };
        preferencesStore.setPreferences(newPrefs);
        const state = get(preferencesStore);
        expect(state.preferences).toEqual(newPrefs);
    });

    it("setLoading updates isLoading", () => {
        preferencesStore.setLoading(true);
        expect(get(preferencesStore).isLoading).toBe(true);

        preferencesStore.setLoading(false);
        expect(get(preferencesStore).isLoading).toBe(false);
    });

    it("setError updates error", () => {
        const errorMsg = "Failed to load preferences";
        preferencesStore.setError(errorMsg);
        expect(get(preferencesStore).error).toBe(errorMsg);

        preferencesStore.setError(null);
        expect(get(preferencesStore).error).toBeNull();
    });

    it("reset restores initial state", () => {
        preferencesStore.setPreferences({
            language: "en" as const,
            theme: "dark" as const,
            fontSize: "large" as const,
            notifications: false,
        });
        preferencesStore.setLoading(true);
        preferencesStore.setError("some error");

        preferencesStore.reset();

        const state = get(preferencesStore);
        expect(state.preferences).toEqual({
            language: "id",
            theme: "system",
            fontSize: "medium",
            notifications: true,
        });
        expect(state.isLoading).toBe(false);
        expect(state.error).toBeNull();
    });
});

describe("userPreferences derived store", () => {
    beforeEach(() => {
        preferencesStore.reset();
    });

    it("returns the preferences object", () => {
        const prefs = get(userPreferences);
        expect(prefs).toEqual({
            language: "id",
            theme: "system",
            fontSize: "medium",
            notifications: true,
        });
    });

    it("updates when store changes", () => {
        const newPrefs = {
            language: "en" as const,
            theme: "dark" as const,
            fontSize: "large" as const,
            notifications: false,
        };
        preferencesStore.setPreferences(newPrefs);
        expect(get(userPreferences)).toEqual(newPrefs);
    });
});

describe("preferencesLoading derived store", () => {
    beforeEach(() => {
        preferencesStore.reset();
    });

    it("returns isLoading boolean", () => {
        expect(get(preferencesLoading)).toBe(false);
    });

    it("updates when store changes", () => {
        preferencesStore.setLoading(true);
        expect(get(preferencesLoading)).toBe(true);

        preferencesStore.setLoading(false);
        expect(get(preferencesLoading)).toBe(false);
    });
});
