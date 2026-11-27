import { saveLocalOnly } from "@shared/utils/sync.util";
import { projectsState, type Task } from "$lib/stores/projects/projects.svelte";
import { notificationPreferencesState } from "../stores/notification-preferences.store.svelte";
import { sendNotification } from "../services/notification.service";

const REMEMBER_STORAGE = "notifications_reminded_tasks";

// Keys of tasks already reminded, to avoid duplicate desktop alerts.
const remindedKeys = new Set<string>();

function loadRemembered() {
    if (typeof window === "undefined") return;
    try {
        const raw = localStorage.getItem(REMEMBER_STORAGE);
        if (raw) {
            const arr = JSON.parse(raw);
            if (Array.isArray(arr)) arr.forEach((k) => typeof k === "string" && remindedKeys.add(k));
        }
    } catch {
        /* ignore */
    }
}

function persistRemembered() {
    if (typeof window === "undefined") return;
    const arr = [...remindedKeys];
    localStorage.setItem(REMEMBER_STORAGE, JSON.stringify(arr));
    saveLocalOnly(REMEMBER_STORAGE, JSON.stringify(arr)).catch(() => {});
}

function taskDueAt(task: Task): Date | null {
    if (!task.targetDate) return null;
    const time = task.targetTime || "09:00";
    const d = new Date(`${task.targetDate}T${time}:00`);
    return isNaN(d.getTime()) ? null : d;
}

/** Stable key per task+due, so editing the due time re-arms the reminder. */
export function taskReminderKey(projectId: string, task: Task): string {
    return `${projectId}:${task.id}:${task.targetDate || ""}:${task.targetTime || ""}`;
}

function formatDue(d: Date): string {
    const date = d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
    const time = d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
    return `${date}, ${time}`;
}

/**
 * Evaluate all local project tasks and fire a "task reminder" notification
 * for any task that is due within the configured lead window.
 */
export function checkTaskReminders(now: Date = new Date()) {
    if (typeof window === "undefined") return;
    const lead = notificationPreferencesState.getRule("task-reminder")?.leadMinutes ?? 10;
    if (lead <= 0) return;

    for (const project of projectsState.projects) {
        for (const task of project.tasks || []) {
            if (task.completed) continue;
            const due = taskDueAt(task);
            if (!due) continue;
            const diffMin = (due.getTime() - now.getTime()) / 60000;
            if (diffMin <= 0 || diffMin > lead) continue;

            const key = taskReminderKey(project.id, task);
            if (remindedKeys.has(key)) continue;
            remindedKeys.add(key);
            persistRemembered();

            sendNotification({
                type: "task-reminder",
                title: "Task Reminder",
                body: `Task "${task.name}" is due at ${formatDue(due)} in project "${project.name}".`,
                entityId: project.id,
                entityType: "project",
            }).catch(() => {});
        }
    }
}

let started = false;

/** Start the periodic reminder scheduler (idempotent). */
export function startReminderScheduler(intervalMs = 30000) {
    if (started || typeof window === "undefined") return;
    started = true;
    loadRemembered();
    checkTaskReminders();
    setInterval(() => checkTaskReminders(), intervalMs);
}

/** Re-evaluate immediately after task data changes (idempotent). */
export function scheduleTaskReminderCheck() {
    checkTaskReminders();
}
