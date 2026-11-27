import { uiState } from "$lib/stores/ui/ui.svelte";
import { notificationsState } from "../stores/notifications.store.svelte";
import { notificationPreferencesState } from "../stores/notification-preferences.store.svelte";
import type { NotificationChannel, NotificationItem, NotificationType } from "../types/notification.type";

/**
 * Central notification engine. Routes a notification to the in-app center
 * and, when the management rule for that type allows it, to the desktop
 * (macOS / Windows) via the Tauri notification plugin.
 */

type DesktopBackend = "tauri" | "web" | "unsupported";

async function resolveDesktopBackend(): Promise<DesktopBackend> {
    if (typeof window === "undefined") return "unsupported";
    try {
        await import("@tauri-apps/plugin-notification");
        return "tauri";
    } catch {
        return "web";
    }
}

/** Whether desktop notifications are currently permitted. */
export async function canSendDesktop(): Promise<boolean> {
    if (typeof window === "undefined") return false;
    if (!uiState.notificationsEnabled) return false;
    const backend = await resolveDesktopBackend();
    if (backend === "tauri") {
        try {
            const mod = await import("@tauri-apps/plugin-notification");
            return await mod.isPermissionGranted();
        } catch {
            return false;
        }
    }
    return "Notification" in window && Notification.permission === "granted";
}

/**
 * Send a raw desktop (macOS / Windows) notification. Automatically requests
 * permission the first time (macOS shows a system prompt), so a notification
 * never silently fails because permission was never asked for.
 */
export async function sendDesktopNotification(title: string, body: string): Promise<boolean> {
    if (typeof window === "undefined") return false;
    if (!uiState.notificationsEnabled) return false;

    const backend = await resolveDesktopBackend();

    if (backend === "tauri") {
        // Native delivery first. On macOS this uses the modern
        // `UNUserNotificationCenter` (via the `notify_desktop` command), which
        // shows the notification as the Civly app itself, presents a real
        // permission dialog on first use, and shows a banner even while the app
        // is in the foreground. The plugin's NSUserNotificationCenter path
        // cannot do that, so it is only a fallback. Returns false on non-macOS.
        try {
            const { invoke } = await import("@tauri-apps/api/core");
            const delivered = await invoke<boolean>("notify_desktop", { title, body });
            if (delivered === true) {
                uiState.setNotificationPermissionDecision(true);
                return true;
            }
        } catch {
            /* fall through to the notification plugin */
        }
        try {
            const mod = await import("@tauri-apps/plugin-notification");
            let granted = await mod.isPermissionGranted();
            if (!granted) {
                const res = await mod.requestPermission();
                granted = res === "granted";
            }
            if (!granted) return false;
            await mod.sendNotification({ title, body });
            uiState.setNotificationPermissionDecision(true);
            return true;
        } catch {
            /* fall through to the web Notification API */
        }
    }

    try {
        if (!("Notification" in window)) return false;
        if (Notification.permission !== "granted") {
            const res = await Notification.requestPermission();
            if (res !== "granted") return false;
        }
        new Notification(title, { body });
        uiState.setNotificationPermissionDecision(true);
        return true;
    } catch {
        return false;
    }
}

export interface SendNotificationInput {
    type: NotificationType;
    title: string;
    body: string;
    entityId?: string;
    entityType?: string;
    /** Defaults to "both" (in-app + desktop when the rule allows desktop). */
    channels?: NotificationChannel;
}

/**
 * Create a notification. Always records it in the in-app center (unless the
 * rule for its type is disabled), and also delivers it to the desktop when
 * the management rule enables the desktop channel.
 */
export async function sendNotification(input: SendNotificationInput): Promise<NotificationItem | null> {
    const rule = notificationPreferencesState.getRule(input.type);
    if (rule && !rule.enabled) return null;

    const item = notificationsState.push({
        type: input.type,
        title: input.title,
        body: input.body,
        entityId: input.entityId,
        entityType: input.entityType,
    });

    const channel = input.channels ?? "both";
    const wantsDesktop = channel === "both" || channel === "desktop";
    const ruleAllowsDesktop = rule ? rule.desktopEnabled : true;
    if (wantsDesktop && ruleAllowsDesktop) {
        sendDesktopNotification(input.title, input.body).catch(() => {});
    }
    return item;
}
