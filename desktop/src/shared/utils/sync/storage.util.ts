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

export async function getAllLocalPreferences(): Promise<Record<string, string>> {
    try {
        return await invoke<Record<string, string>>("get_all_preferences");
    } catch (e) {
        return {};
    }
}
