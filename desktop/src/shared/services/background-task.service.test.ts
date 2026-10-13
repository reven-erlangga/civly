import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockInvoke } = vi.hoisted(() => ({ mockInvoke: vi.fn() }));

vi.mock("@tauri-apps/api/core", () => ({
    invoke: (...args: unknown[]) => mockInvoke(...args),
}));

import {
    startBackgroundTask,
    updateTaskProgress,
    completeBackgroundTask,
    failBackgroundTask,
    cancelBackgroundTask,
    getTaskSnapshot,
} from "./background-task.service";

describe("background-task.service", () => {
    beforeEach(() => mockInvoke.mockReset());

    it("startBackgroundTask sends kind and label, returns the task id", async () => {
        mockInvoke.mockResolvedValue("task-1");

        await expect(startBackgroundTask("sync", "Syncing data")).resolves.toBe("task-1");
        expect(mockInvoke).toHaveBeenCalledWith("start_background_task", {
            kind: "sync",
            label: "Syncing data",
        });
    });

    it("updateTaskProgress sends camelCase taskId and progress", async () => {
        mockInvoke.mockResolvedValue(undefined);

        await updateTaskProgress("task-1", 0.5);

        expect(mockInvoke).toHaveBeenCalledWith("update_task_progress", {
            taskId: "task-1",
            progress: 0.5,
        });
    });

    it("completeBackgroundTask sends only the taskId", async () => {
        mockInvoke.mockResolvedValue(undefined);

        await completeBackgroundTask("task-1");

        expect(mockInvoke).toHaveBeenCalledWith("complete_background_task", { taskId: "task-1" });
    });

    it("failBackgroundTask sends taskId and error", async () => {
        mockInvoke.mockResolvedValue(undefined);

        await failBackgroundTask("task-1", "boom");

        expect(mockInvoke).toHaveBeenCalledWith("fail_background_task", {
            taskId: "task-1",
            error: "boom",
        });
    });

    it("cancelBackgroundTask sends only the taskId", async () => {
        mockInvoke.mockResolvedValue(undefined);

        await cancelBackgroundTask("task-1");

        expect(mockInvoke).toHaveBeenCalledWith("cancel_background_task", { taskId: "task-1" });
    });

    it("getTaskSnapshot returns the snapshot payload", async () => {
        const snapshot = { active_count: 1, tasks: [] };
        mockInvoke.mockResolvedValue(snapshot);

        await expect(getTaskSnapshot()).resolves.toEqual(snapshot);
        expect(mockInvoke).toHaveBeenCalledWith("get_task_snapshot");
    });
});
