import { invoke } from "@tauri-apps/api/core";

let cachedFingerprint: string | null = null;
let fingerprintPromise: Promise<string> | null = null;

export async function getDeviceFingerprint(): Promise<string> {
    if (cachedFingerprint) return cachedFingerprint;
    if (fingerprintPromise) return fingerprintPromise;

    fingerprintPromise = (async () => {
        try {
            const fp = await invoke<string>("get_device_fingerprint");
            cachedFingerprint = fp || "unknown-machine-uuid:unknown-motherboard-uuid:unknown-cpu-id";
        } catch (e) {
            console.warn("Tauri invoke failed, using fallback fingerprint:", e);
            cachedFingerprint = "web-machine-uuid:web-motherboard-uuid:web-cpu-id";
        }
        return cachedFingerprint!;
    })();

    return fingerprintPromise;
}

/** Header API-key instansi bila admin sudah menempelkannya di Preferensi. */
export function getApiKeyHeader(): Record<string, string> {
    try {
        const key = typeof localStorage !== "undefined" ? localStorage.getItem("pref_backend_api_key") : null;
        return key ? { "X-API-Key": key } : {};
    } catch {
        return {};
    }
}

export async function getDeviceHeaders(): Promise<Record<string, string>> {
    const rawFp = await getDeviceFingerprint();
    const parts = rawFp.split(":");

    // Device fingerprint headers — per-device scoping (sticky notes, banner
    // views). Plus X-API-Key instansi bila dikonfigurasi (bukan login user).
    return {
        ...getApiKeyHeader(),
        "X-Machine-UUID": parts[0] || "unknown-machine-uuid",
        "X-Motherboard-UUID": parts[1] || "unknown-motherboard-uuid",
        "X-CPU-ID": parts[2] || "unknown-cpu-id",
        "X-System-UUID": parts[3] || parts[0] || "unknown-system-uuid",
        "X-Disk-Serial": parts[4] || "unknown-disk-serial",
        "X-MAC-Address": parts[5] || "00:00:00:00:00:00",
        "X-App-Version": "1.0.0",
    };
}
