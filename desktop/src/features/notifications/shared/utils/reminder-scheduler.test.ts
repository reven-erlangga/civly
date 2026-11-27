import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

const mocks = vi.hoisted(() => {
    return {
        sendNotification: vi.fn().mockResolvedValue({}),
        saveLocalOnly: vi.fn().mockResolvedValue(undefined),
        projectsState: { projects: [] as any[] },
        prefsState: { rules: [] as any[] },
    };
});

vi.mock("@shared/utils/sync.util", () => ({
    saveLocalOnly: (...args: unknown[]) => mocks.saveLocalOnly(...args),
}));

vi.mock("$lib/stores/projects/projects.svelte", () => ({
    projectsState: mocks.projectsState,
}));

vi.mock("../stores/notification-preferences.store.svelte", () => ({
    notificationPreferencesState: {
        getRule: (type: string) => mocks.prefsState.rules.find((r: any) => r.type === type),
    },
}));

vi.mock("../services/notification.service", () => ({
    sendNotification: (input: unknown) => mocks.sendNotification(input),
}));

import {
    checkTaskReminders,
    taskReminderKey,
} from "./reminder-scheduler";

function makeTask(over: any = {}) {
    return { id: "T1", name: "Task 1", completed: false, targetDate: "2026-08-22", targetTime: "10:00", ...over };
}

function makeProject(tasks: any[]) {
    return { id: "P1", name: "Project A", tasks };
}

// Fixed base "now" and due times so the lead-window math is deterministic.
const NOW = new Date("2026-08-22T10:00:00");

describe("reminder-scheduler", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.projectsState.projects = [];
        mocks.prefsState.rules = [{ type: "task-reminder", leadMinutes: 10 }];
        localStorage.clear();
    });

    afterEach(() => {
        vi.clearAllMocks();
        localStorage.clear();
    });

    it("builds a reminder key that includes the due time (re-arms on edit)", () => {
        const projectId = "P1";
        const key1 = taskReminderKey(projectId, makeTask({ targetTime: "10:00" }));
        const key2 = taskReminderKey(projectId, makeTask({ targetTime: "11:00" }));
        expect(key1).not.toBe(key2);
        expect(key1).toContain("10:00");
    });

    it("does not fire for tasks outside the lead window", () => {
        mocks.projectsState.projects = [makeProject([makeTask({ targetDate: "2026-08-22", targetTime: "11:00" })])];
        checkTaskReminders(NOW);
        expect(mocks.sendNotification).not.toHaveBeenCalled();
    });

    it("fires a reminder for a task due within the lead window", () => {
        mocks.projectsState.projects = [makeProject([makeTask({ id: "T1", targetDate: "2026-08-22", targetTime: "10:07" })])];
        checkTaskReminders(NOW);
        expect(mocks.sendNotification).toHaveBeenCalledTimes(1);
        const input = mocks.sendNotification.mock.calls[0][0];
        expect(input.type).toBe("task-reminder");
        expect(input.body).toContain("Task 1");
    });

    it("does not fire twice for the same task", () => {
        mocks.projectsState.projects = [makeProject([makeTask({ id: "T2", targetDate: "2026-08-22", targetTime: "10:07" })])];
        checkTaskReminders(NOW);
        checkTaskReminders(NOW);
        expect(mocks.sendNotification).toHaveBeenCalledTimes(1);
    });

    it("skips completed tasks", () => {
        mocks.projectsState.projects = [makeProject([makeTask({ completed: true, targetDate: "2026-08-22", targetTime: "10:07" })])];
        checkTaskReminders(NOW);
        expect(mocks.sendNotification).not.toHaveBeenCalled();
    });

    it("does nothing when the task-reminder rule disables reminders", () => {
        mocks.prefsState.rules = [{ type: "task-reminder", leadMinutes: 0 }];
        mocks.projectsState.projects = [makeProject([makeTask({ targetDate: "2026-08-22", targetTime: "10:07" })])];
        checkTaskReminders(NOW);
        expect(mocks.sendNotification).not.toHaveBeenCalled();
    });
});
