/**
 * Background Task Store
 *
 * Reactive Svelte store that tracks all background tasks.
 * Listens for `tray:tasks-changed` events from the Rust backend and
 * keeps the local state in sync.
 */

import { writable, derived, get } from "svelte/store";
import { listen } from "@tauri-apps/api/event";
import {
  getTaskSnapshot,
  startBackgroundTask as startTask,
  updateTaskProgress as updateProgress,
  completeBackgroundTask as completeTask,
  failBackgroundTask as failTask,
  cancelBackgroundTask as cancelTask,
  type BackgroundTask,
  type TaskKind,
  type TaskSnapshot,
} from "../services/background-task.service";

// ── State ────────────────────────────────────────────────────────────────

interface BackgroundTaskState {
  /** All tasks (active + completed/failed). */
  tasks: BackgroundTask[];
  /** Number of currently active tasks. */
  activeCount: number;
  /** Whether the initial snapshot has been loaded. */
  loaded: boolean;
}

const initialState: BackgroundTaskState = {
  tasks: [],
  activeCount: 0,
  loaded: false,
};

export const backgroundTaskStore = writable<BackgroundTaskState>(initialState);

// ── Derived convenience stores ───────────────────────────────────────────

/** Tasks currently running or pending. */
export const activeTasks = derived(backgroundTaskStore, ($s) =>
  $s.tasks.filter(
    (t) => t.status === "pending" || t.status === "running",
  ),
);

/** Tasks that completed, failed, or were cancelled (most recent first). */
export const recentTasks = derived(backgroundTaskStore, ($s) =>
  $s.tasks
    .filter(
      (t) =>
        t.status === "completed" ||
        t.status === "failed" ||
        t.status === "cancelled",
    )
    .sort((a, b) => b.updated_at - a.updated_at),
);

/** Is any task currently active? Useful for showing a loading indicator. */
export const hasActiveTasks = derived(backgroundTaskStore, ($s) => $s.activeCount > 0);

// ── Actions ──────────────────────────────────────────────────────────────

/**
 * Start a new background task and return its id.
 * The tray + store are updated automatically via the event listener.
 */
export async function startBackgroundTask(
  kind: TaskKind,
  label: string,
): Promise<string> {
  return startTask(kind, label);
}

/** Update progress for a running task. */
export async function updateTaskProgress(
  taskId: string,
  progress: number,
): Promise<void> {
  return updateProgress(taskId, progress);
}

/** Mark a task as completed. */
export async function completeBackgroundTask(taskId: string): Promise<void> {
  return completeTask(taskId);
}

/** Mark a task as failed. */
export async function failBackgroundTask(
  taskId: string,
  error: string,
): Promise<void> {
  return failTask(taskId, error);
}

/** Cancel a running/pending task. */
export async function cancelBackgroundTask(taskId: string): Promise<void> {
  return cancelTask(taskId);
}

// ── Initialization ───────────────────────────────────────────────────────

let initialized = false;

/**
 * Initialize the store: fetch the initial snapshot and start listening
 * for tray:tasks-changed events. Safe to call multiple times (no-op after
 * the first call).
 */
export function initBackgroundTaskStore(): void {
  if (initialized) return;
  initialized = true;

  // 1. Fetch the current snapshot from Rust
  getTaskSnapshot()
    .then((snap) => {
      backgroundTaskStore.set({
        tasks: snap.tasks,
        activeCount: snap.active_count,
        loaded: true,
      });
    })
    .catch(() => {
      backgroundTaskStore.update((s) => ({ ...s, loaded: true }));
    });

  // 2. Listen for real-time updates from the Rust backend
  listen<TaskSnapshot>("tray:tasks-changed", (event) => {
    backgroundTaskStore.set({
      tasks: event.payload.tasks,
      activeCount: event.payload.active_count,
      loaded: true,
    });
  }).catch(() => {});
}
