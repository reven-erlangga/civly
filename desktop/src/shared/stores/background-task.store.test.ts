import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

const { mockInvoke, mockListen, mockGetTaskSnapshot } = vi.hoisted(() => ({
    mockInvoke: vi.fn(),
    mockListen: vi.fn(),
    mockGetTaskSnapshot: vi.fn(),
}));

vi.mock("@tauri-apps/api/core", () => ({
    invoke: (...args: unknown[]) => mockInvoke(...args),
}));
vi.mock("@tauri-apps/api/event", () => ({
    listen: (...args: unknown[]) => mockListen(...args),
}));

vi.mock("../services/background-task.service", async (importOriginal) => ({
    ...(await importOriginal<object>()),
    getTaskSnapshot: (...args: unknown[]) => mockGetTaskSnapshot(...args),
}));

// Module-level `initialized` flag — fresh import per test via resetModules.
const importStore = () => import("./background-task.store");
import type { TaskSnapshot } from "../services/background-task.service";

const task = (overrides: Partial<TaskSnapshot["tasks"][number]> = {}) => ({
    id: "task-1",
    kind: "sync" as const,
    label: "Sync",
    status: "running" as const,
    progress: null,
    created_at: 1,
    updated_at: 1,
    ...overrides,
});

describe("background-task.store", () => {
    beforeEach(() => {
        mockInvoke.mockReset();
        mockListen.mockReset();
        mockGetTaskSnapshot.mockReset();
        vi.resetModules();
    });

    it("activeTasks keeps only pending/running, hasActiveTasks tracks activeCount", async () => {
        const { backgroundTaskStore, activeTasks, hasActiveTasks } = await importStore();

        backgroundTaskStore.set({
            tasks: [
                task({ id: "a", status: "running" }),
                task({ id: "b", status: "pending" }),
                task({ id: "c", status: "completed" }),
            ],
            activeCount: 2,
            loaded: true,
        });

        expect(get(activeTasks).map((t) => t.id)).toEqual(["a", "b"]);
        expect(get(hasActiveTasks)).toBe(true);

        backgroundTaskStore.set({ tasks: [], activeCount: 0, loaded: true });
        expect(get(hasActiveTasks)).toBe(false);
    });

    it("recentTasks filters finished tasks, newest first", async () => {
        const { backgroundTaskStore, recentTasks } = await importStore();

        backgroundTaskStore.set({
            tasks: [
                task({ id: "old", status: "completed", updated_at: 10 }),
                task({ id: "new", status: "failed", updated_at: 20 }),
                task({ id: "run", status: "running", updated_at: 30 }),
            ],
            activeCount: 1,
            loaded: true,
        });

        expect(get(recentTasks).map((t) => t.id)).toEqual(["new", "old"]);
    });

    it("initBackgroundTaskStore loads the snapshot once and listens for tray events", async () => {
        mockGetTaskSnapshot.mockResolvedValue({ active_count: 1, tasks: [task()] });
        mockListen.mockResolvedValue(undefined);
        const { backgroundTaskStore, initBackgroundTaskStore } = await importStore();

        initBackgroundTaskStore();
        initBackgroundTaskStore(); // second call is a no-op

        await vi.waitFor(() =>
            expect(get(backgroundTaskStore)).toEqual({
                tasks: [task()],
                activeCount: 1,
                loaded: true,
            }),
        );
        expect(mockGetTaskSnapshot).toHaveBeenCalledTimes(1);
        expect(mockListen).toHaveBeenCalledTimes(1);
        expect(mockListen).toHaveBeenCalledWith("tray:tasks-changed", expect.any(Function));
    });

    it("tray:tasks-changed event replaces store state", async () => {
        mockGetTaskSnapshot.mockResolvedValue({ active_count: 0, tasks: [] });
        mockListen.mockResolvedValue(undefined);
        const { backgroundTaskStore, initBackgroundTaskStore } = await importStore();

        initBackgroundTaskStore();
        await vi.waitFor(() => expect(mockListen).toHaveBeenCalled());

        const handler = mockListen.mock.calls[0][1] as (e: {
            payload: TaskSnapshot;
        }) => void;
        handler({ payload: { active_count: 1, tasks: [task()] } });

        expect(get(backgroundTaskStore)).toEqual({
            tasks: [task()],
            activeCount: 1,
            loaded: true,
        });
    });

    it("init marks loaded even when the snapshot fails (offline safe)", async () => {
        mockGetTaskSnapshot.mockRejectedValue(new Error("no backend"));
        mockListen.mockResolvedValue(undefined);
        const { backgroundTaskStore, initBackgroundTaskStore } = await importStore();

        initBackgroundTaskStore();

        await vi.waitFor(() => expect(get(backgroundTaskStore)).toMatchObject({ loaded: true }));
    });

    it("startBackgroundTask delegates to the service", async () => {
        mockInvoke.mockResolvedValue("task-9");
        const { startBackgroundTask } = await importStore();

        await expect(startBackgroundTask("backup", "Backup")).resolves.toBe("task-9");
        expect(mockInvoke).toHaveBeenCalledWith("start_background_task", {
            kind: "backup",
            label: "Backup",
        });
    });
});
