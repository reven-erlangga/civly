import { uiState } from "$lib/stores/ui.svelte";
import { tabsState } from "$lib/stores/tabs.svelte";

/**
 * PermissionGate store — manages notification/microphone permission checks,
 * allow/deny logic, and preference navigation.
 */
export class PermissionGateStore {
    isBusy = $state(false);
    lastError = $state("");
    notificationBackend = $state<"tauri" | "web" | "unsupported">("unsupported");
    notificationPermission = $state<"unknown" | "granted" | "denied" | "unsupported">("unknown");
    micPermission = $state<"unknown" | "granted" | "denied" | "unsupported">("unknown");

    async refreshStatuses() {
        if (typeof window === "undefined") return;

        if (this.notificationBackend === "unsupported") {
            try {
                await import("@tauri-apps/plugin-notification");
                this.notificationBackend = "tauri";
            } catch {
                this.notificationBackend = "web";
            }
        }

        if (this.notificationBackend === "tauri") {
            try {
                const mod = await import("@tauri-apps/plugin-notification");
                const granted = await mod.isPermissionGranted();
                this.notificationPermission = granted ? "granted" : "unknown";
            } catch {
                this.notificationPermission = "unsupported";
            }
        } else if ("Notification" in window) {
            this.notificationPermission = Notification.permission === "default" ? "unknown" : Notification.permission;
        } else {
            this.notificationPermission = "unsupported";
            this.notificationBackend = "unsupported";
        }

        if (!navigator.mediaDevices?.getUserMedia) {
            this.micPermission = "unsupported";
        } else {
            this.micPermission = "unknown";
        }
    }

    openPreferences() {
        tabsState.openTab("settings", "Preferences", "/settings", "m-gear");
    }

    async allowNotifications() {
        this.lastError = "";
        this.isBusy = true;
        try {
            await this.refreshStatuses();

            if (this.notificationBackend === "tauri") {
                const mod = await import("@tauri-apps/plugin-notification");
                const granted = await mod.isPermissionGranted();
                if (granted) {
                    uiState.setNotificationPermissionDecision(true);
                    this.notificationPermission = "granted";
                    return;
                }
                const res = await mod.requestPermission();
                uiState.setNotificationPermissionDecision(!!res);
                this.notificationPermission = res ? "granted" : "unknown";
                return;
            }

            if (!("Notification" in window)) {
                uiState.setNotificationPermissionDecision(false);
                this.notificationPermission = "unsupported";
                return;
            }
            if (Notification.permission === "granted") {
                uiState.setNotificationPermissionDecision(true);
                this.notificationPermission = "granted";
                return;
            }
            if (Notification.permission === "denied") {
                uiState.setNotificationPermissionDecision(false);
                this.notificationPermission = "denied";
                return;
            }
            const res = await Notification.requestPermission();
            this.notificationPermission = res === "default" ? "unknown" : res;
            uiState.setNotificationPermissionDecision(res === "granted");
        } catch (e) {
            this.lastError = e instanceof Error ? e.message : String(e);
            uiState.setNotificationPermissionDecision(false);
        } finally {
            this.isBusy = false;
            uiState.closePermissionGateIfDone();
        }
    }

    denyNotifications() {
        uiState.setNotificationPermissionDecision(false);
        uiState.closePermissionGateIfDone();
    }

    async allowMicrophone() {
        this.lastError = "";
        this.isBusy = true;
        try {
            if (!navigator.mediaDevices?.getUserMedia) {
                uiState.setMicrophonePermissionDecision(false);
                this.micPermission = "unsupported";
                return;
            }
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            for (const track of stream.getTracks()) track.stop();
            uiState.setMicrophonePermissionDecision(true);
            this.micPermission = "granted";
        } catch {
            this.micPermission = "denied";
            uiState.setMicrophonePermissionDecision(false);
        } finally {
            this.isBusy = false;
            uiState.closePermissionGateIfDone();
        }
    }

    denyMicrophone() {
        uiState.setMicrophonePermissionDecision(false);
        uiState.closePermissionGateIfDone();
    }
}
