import { invoke } from "@tauri-apps/api/core";

export async function saveLocalOnly(key: string, value: string): Promise<void> {
    try {
        await invoke("set_preference", { key, value });
    } catch (e) {
        console.warn("Tauri invoke set_preference failed, falling back to localStorage:", e);
        if (typeof window !== "undefined") {
            localStorage.setItem(key, value);
        }
    }
}

export async function getLocalPreference(key: string): Promise<string | null> {
    try {
        return await invoke<string | null>("get_preference", { key });
    } catch (e) {
        if (typeof window !== "undefined") {
            return localStorage.getItem(key);
        }
        return null;
    }
}

export async function getAllLocalPreferences(): Promise<Record<string, string>> {
    try {
        return await invoke<Record<string, string>>("get_all_preferences");
    } catch (e) {
        return {};
    }
}
