import { saveLocalOnly, getLocalPreference } from "@shared/utils/sync.util";
import type { NotificationRule, NotificationType } from "../types/notification.type";

const STORAGE_KEY = "notification_rules";

export const DEFAULT_RULES: NotificationRule[] = [
    {
        type: "task-reminder",
        label: "Task Reminder",
        description: "Remind me before a task is due.",
        enabled: true,
        desktopEnabled: true,
        leadMinutes: 10,
    },
    {
        type: "system",
        label: "System Alerts",
        description: "Sync, backup, and system events.",
        enabled: true,
        desktopEnabled: true,
        leadMinutes: 0,
    },
    {
        type: "general",
        label: "General",
        description: "General app notifications.",
        enabled: true,
        desktopEnabled: false,
        leadMinutes: 0,
    },
];

function isRule(r: unknown): r is NotificationRule {
    if (!r || typeof r !== "object") return false;
    const o = r as Record<string, unknown>;
    return typeof o.type === "string" && typeof o.label === "string";
}

function mergeDefaults(parsed: unknown): NotificationRule[] {
    if (!Array.isArray(parsed) || parsed.length === 0) {
        return DEFAULT_RULES.map((r) => ({ ...r }));
    }
    return DEFAULT_RULES.map((def) => {
        const found = parsed.find((p) => p && isRule(p) && p.type === def.type);
        return found ? { ...def, ...found } : { ...def };
    });
}

/**
 * Manages which notification types become desktop (macOS / Windows)
 * notifications, and how far ahead reminders fire.
 */
class NotificationPreferencesState {
    rules = $state<NotificationRule[]>(DEFAULT_RULES.map((r) => ({ ...r })));

    constructor() {
        if (typeof window !== "undefined") {
            this.hydrate();
        }
    }

    private async hydrate() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) this.rules = mergeDefaults(JSON.parse(raw));
        } catch {
            /* ignore */
        }
        try {
            const stored = await getLocalPreference(STORAGE_KEY);
            if (stored) this.rules = mergeDefaults(JSON.parse(stored));
        } catch {
            /* ignore */
        }
    }

    private persist() {
        if (typeof window !== "undefined") {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.rules));
        }
        saveLocalOnly(STORAGE_KEY, JSON.stringify(this.rules)).catch(() => {});
    }

    getRule(type: NotificationType): NotificationRule | undefined {
        return this.rules.find((r) => r.type === type);
    }

    updateRule(type: NotificationType, patch: Partial<NotificationRule>) {
        this.rules = this.rules.map((r) =>
            r.type === type ? { ...r, ...patch, type } : r,
        );
        this.persist();
    }

    setEnabled(type: NotificationType, enabled: boolean) {
        this.updateRule(type, { enabled });
    }

    setDesktopEnabled(type: NotificationType, desktopEnabled: boolean) {
        this.updateRule(type, { desktopEnabled });
    }

    setLeadMinutes(type: NotificationType, leadMinutes: number) {
        this.updateRule(type, { leadMinutes });
    }

    resetAll() {
        this.rules = DEFAULT_RULES.map((r) => ({ ...r }));
        this.persist();
    }
}

export const notificationPreferencesState = new NotificationPreferencesState();
