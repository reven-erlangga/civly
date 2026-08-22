import { saveLocalOnly, getLocalPreference } from "@shared/utils/sync.util";
import type { NotificationItem } from "../types/notification.type";

const STORAGE_KEY = "notifications_list";

function isValid(n: unknown): n is NotificationItem {
    if (!n || typeof n !== "object") return false;
    const o = n as Record<string, unknown>;
    return (
        typeof o.id === "string" &&
        typeof o.title === "string" &&
        typeof o.body === "string" &&
        typeof o.createdAt === "number"
    );
}

/**
 * In-app notification center. Keeps a bounded list of notifications and
 * exposes the unread count for the bell badge.
 */
class NotificationsState {
    items = $state<NotificationItem[]>([]);

    constructor() {
        if (typeof window !== "undefined") {
            this.hydrate();
        }
    }

    private async hydrate() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) this.items = parsed.filter(isValid);
            }
        } catch {
            /* ignore corrupt storage */
        }
        try {
            const stored = await getLocalPreference(STORAGE_KEY);
            if (stored) {
                const parsed = JSON.parse(stored);
                if (Array.isArray(parsed) && parsed.length) {
                    this.items = parsed.filter(isValid);
                }
            }
        } catch {
            /* ignore */
        }
    }

    get unreadCount(): number {
        return this.items.filter((n) => !n.read).length;
    }

    private persist() {
        if (typeof window !== "undefined") {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.items));
        }
        saveLocalOnly(STORAGE_KEY, JSON.stringify(this.items)).catch(() => {});
    }

    push(
        input: Omit<NotificationItem, "id" | "createdAt" | "read"> &
            Partial<Pick<NotificationItem, "id" | "createdAt" | "read">>,
    ): NotificationItem {
        const item: NotificationItem = {
            id: input.id ?? `NTF-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            type: input.type,
            title: input.title,
            body: input.body,
            entityId: input.entityId,
            entityType: input.entityType,
            createdAt: input.createdAt ?? Date.now(),
            read: input.read ?? false,
        };
        this.items = [item, ...this.items].slice(0, 200);
        this.persist();
        return item;
    }

    markRead(id: string) {
        const it = this.items.find((n) => n.id === id);
        if (it && !it.read) {
            it.read = true;
            this.items = [...this.items];
            this.persist();
        }
    }

    markAllRead() {
        if (this.items.some((n) => !n.read)) {
            this.items = this.items.map((n) => ({ ...n, read: true }));
            this.persist();
        }
    }

    remove(id: string) {
        this.items = this.items.filter((n) => n.id !== id);
        this.persist();
    }

    clearAll() {
        this.items = [];
        this.persist();
    }
}

export const notificationsState = new NotificationsState();
