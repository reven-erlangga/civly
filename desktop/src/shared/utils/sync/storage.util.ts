import { invoke } from "@tauri-apps/api/core";

export async function saveLocalOnly(key: string, value: string): Promise<void> {
    if (typeof window !== "undefined") {
        try {
            localStorage.setItem(key, value);
        } catch {}
    }
    try {
        await invoke("set_preference", { key, value });
    } catch (e) {
        console.warn("Tauri invoke set_preference failed:", e);
    }
}

export async function getLocalPreference(key: string): Promise<string | null> {
    try {
        const val = await invoke<string | null>("get_preference", { key });
        if (val !== null && val !== undefined) return val;
    } catch (e) {
        // fallback to localStorage
    }
    if (typeof window !== "undefined") {
        return localStorage.getItem(key);
    }
    return null;
}

export async function getLocalPreferencesByPrefix(prefix: string): Promise<Record<string, string>> {
    try {
        const all = await invoke<Record<string, string>>("get_preferences_by_prefix", { prefix });
        if (all) return all;
    } catch (e) {
        // fall back to localStorage below
    }
    const result: Record<string, string> = {};
    if (typeof window !== "undefined") {
        try {
            for (let i = 0; i < localStorage.length; i += 1) {
                const key = localStorage.key(i);
                if (!key || !key.startsWith(prefix)) continue;
                const value = localStorage.getItem(key);
                if (value !== null) result[key] = value;
            }
        } catch {}
    }
    return result;
}

export async function getAllLocalPreferences(): Promise<Record<string, string>> {
    try {
        const all = await invoke<Record<string, string>>("get_all_preferences");
        if (all) return all;
    } catch (e) {
        // fall back to localStorage below
    }
    const result: Record<string, string> = {};
    if (typeof window !== "undefined") {
        try {
            for (let i = 0; i < localStorage.length; i += 1) {
                const key = localStorage.key(i);
                if (!key) continue;
                const value = localStorage.getItem(key);
                if (value !== null) result[key] = value;
            }
        } catch {}
    }
    return result;
}
