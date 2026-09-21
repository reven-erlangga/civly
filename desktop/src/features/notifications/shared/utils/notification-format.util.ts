import type { NotificationRule } from "../types/notification.type";

/** Pure view formatters for notifications (no state). */

/** Compact relative time: "now", "5m", "3h", "2d". */
export function relativeTime(ts: number): string {
    const diff = Date.now() - ts;
    const min = Math.floor(diff / 60000);
    if (min < 1) return "now";
    if (min < 60) return `${min}m`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h`;
    const d = Math.floor(hr / 24);
    return `${d}d`;
}

/** Human label for a notification type. */
export function typeLabel(type: string): string {
    switch (type) {
        case "task-reminder":
            return "Task Reminder";
        case "system":
            return "System";
        default:
            return "General";
    }
}

/** Whether a rule supports a "remind before due" lead time. */
export function hasLead(rule: NotificationRule): boolean {
    return rule.type === "task-reminder";
}
