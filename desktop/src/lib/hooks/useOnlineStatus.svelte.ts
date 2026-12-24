import { getLocaleTag } from "$lib/utils/i18n";
import { onMount } from "svelte";

/**
 * Composable hook for tracking online/offline status and sync state.
 * Returns reactive $state objects for isOnline, isSyncing, lastSynced.
 * Call once inside the root layout's <script>.
 */
export function useOnlineStatus() {
    let isOnline = $state(true);
    let lastSynced = $state("Never");
    let isSyncing = $state(false);

    function formatTime(date: Date): string {
        return date
            .toLocaleDateString(getLocaleTag(), {
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
            })
            .replace(/\./g, ":");
    }

    function triggerSync() {
        isSyncing = true;
        setTimeout(() => {
            const timeStr = formatTime(new Date());
            lastSynced = timeStr;
            localStorage.setItem("pref_last_synced", timeStr);
            isSyncing = false;
            window.dispatchEvent(new CustomEvent("civly-sync-completed"));
        }, 1500);
    }

    onMount(() => {
        // Restore last synced time
        const stored = localStorage.getItem("pref_last_synced");
        if (stored) {
            lastSynced = stored;
        } else {
            const timeStr = formatTime(new Date());
            lastSynced = timeStr;
            localStorage.setItem("pref_last_synced", timeStr);
        }

        const updateOnlineStatus = () => {
            const prevOnline = isOnline;
            isOnline = typeof navigator !== "undefined" ? navigator.onLine : true;
            if (!prevOnline && isOnline) triggerSync();
        };

        window.addEventListener("online", updateOnlineStatus);
        window.addEventListener("offline", updateOnlineStatus);
        isOnline = typeof navigator !== "undefined" ? navigator.onLine : true;

        return () => {
            window.removeEventListener("online", updateOnlineStatus);
            window.removeEventListener("offline", updateOnlineStatus);
        };
    });

    return {
        get isOnline() { return isOnline; },
        get isSyncing() { return isSyncing; },
        get lastSynced() { return lastSynced; },
    };
}
