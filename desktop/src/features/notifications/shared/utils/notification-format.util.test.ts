import { describe, it, expect, vi, afterEach } from "vitest";
import { relativeTime, typeLabel, hasLead } from "./notification-format.util";
import type { NotificationRule } from "../types/notification.type";

describe("notification-format.util", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("relativeTime formats now/minutes/hours/days", () => {
        const now = Date.now();
        expect(relativeTime(now)).toBe("now");
        expect(relativeTime(now - 30_000)).toBe("now");
        expect(relativeTime(now - 5 * 60_000)).toBe("5m");
        expect(relativeTime(now - 3 * 3_600_000)).toBe("3h");
        expect(relativeTime(now - 2 * 86_400_000)).toBe("2d");
    });

    it("typeLabel maps known types and falls back to General", () => {
        expect(typeLabel("task-reminder")).toBe("Task Reminder");
        expect(typeLabel("system")).toBe("System");
        expect(typeLabel("other")).toBe("General");
    });

    it("hasLead is true only for task-reminder rules", () => {
        const reminder = { type: "task-reminder" } as NotificationRule;
        const system = { type: "system" } as NotificationRule;
        expect(hasLead(reminder)).toBe(true);
        expect(hasLead(system)).toBe(false);
    });
});
