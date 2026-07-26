import { syncMutation, registerSyncMutation, formatGraphqlUrl, saveSession } from "../../../shared/utils/sync.util";
import { TOKEN_LICENSE_MUTATION } from "../graphql/activate-license.graphql";
import { HEARTBEAT_LICENSE_MUTATION } from "../graphql/heartbeat-license.graphql";
import type { ActivationResult, HeartbeatResult } from "../types/activation.type";

// Register mutations for offline queue processing (runs once)
registerSyncMutation("license", "activate", TOKEN_LICENSE_MUTATION);
registerSyncMutation("license", "heartbeat", HEARTBEAT_LICENSE_MUTATION);

export async function activateLicense(
    serverUrl: string,
    code: string
): Promise<ActivationResult> {
    const result = await syncMutation<{
        tokenLicense: { status: string; accessToken: string | null; refreshToken: string | null; expiresIn: number | null; errorCode: string | null };
    }>(
        TOKEN_LICENSE_MUTATION,
        { code },
        "license",
        "activate",
        serverUrl,
    );

    if (!result.success) {
        let errMsg = result.error ?? "Gagal menyimpan data aktivasi.";
        if (errMsg.toLowerCase().includes("failed to fetch") || errMsg.toLowerCase().includes("networkerror")) {
            const targetUrl = formatGraphqlUrl(serverUrl);
            errMsg = `Tidak dapat terhubung ke server backend (${targetUrl}). Pastikan server sudah berjalan dan izin CORS diaktifkan.`;
        }
        return {
            success: false,
            message: errMsg,
            errorCode: "SYNC_FAILED",
        };
    }

    const data = result.data?.tokenLicense;
    if (data) {
        const isSuccess = data.status === "active" || data.status === "SUCCESS" || data.status === "success";
        if (isSuccess && data.accessToken && data.refreshToken && data.expiresIn) {
            await saveSession(data.accessToken, data.refreshToken, data.expiresIn);
        }
        
        let customMessage = "Aktivasi lisensi berhasil.";
        if (!isSuccess) {
            switch (data.errorCode) {
                case "invalid_code":
                    customMessage = "Kode lisensi tidak valid atau tidak ditemukan.";
                    break;
                case "already_activated":
                    customMessage = "Lisensi sudah digunakan di perangkat lain.";
                    break;
                case "revoked":
                    customMessage = "Lisensi ini telah dicabut oleh administrator.";
                    break;
                case "expired":
                    customMessage = "Masa berlaku lisensi sudah habis.";
                    break;
                default:
                    customMessage = `Gagal aktivasi: ${data.errorCode || "Status lisensi tidak aktif"}`;
            }
        }

        return {
            success: isSuccess,
            message: customMessage,
            errorCode: data.errorCode,
            accessToken: data.accessToken,
            refreshToken: data.refreshToken,
            expiresIn: data.expiresIn,
        };
    }

    // Saved locally, will sync when online
    return { success: true, message: "Data aktivasi tersimpan, akan disinkronkan saat online." };
}

export async function heartbeatLicense(
    serverUrl: string,
    code: string
): Promise<HeartbeatResult> {
    // Helper to enforce a request timeout (10 seconds)
    const timeoutMs = 10000;
    function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
        return new Promise<T>((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error(`Request timed out after ${ms} ms`)), ms);
            p.then((val) => {
                clearTimeout(timer);
                resolve(val);
            }).catch((err) => {
                clearTimeout(timer);
                reject(err);
            });
        });
    }

    const result = await withTimeout(
        syncMutation<{
            heartbeatLicense: { status: string; errorCode: string | null };
        }>(
            HEARTBEAT_LICENSE_MUTATION,
            { code },
            "license",
            "heartbeat",
            serverUrl,
        ),
        timeoutMs,
    );

    if (!result.success) {
        const msg = result.error ?? `Heartbeat request failed (timeout ${timeoutMs} ms)`;
        return { success: false, status: "error", errorCode: "SYNC_FAILED", message: msg } as any;
    }

    const data = result.data?.heartbeatLicense;
    if (data) {
        const isSuccess = data.status === "active" || data.status === "SUCCESS" || data.status === "success";
        return { success: isSuccess, status: data.status, errorCode: data.errorCode };
    }

    return { success: true, status: "queued" };
}
