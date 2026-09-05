/**
 * Background Task Service
 *
 * Thin wrapper around Tauri invoke commands for managing background tasks.
 * All mutations automatically update the tray icon and emit events.
 */

import { invoke } from "@tauri-apps/api/core";

// ── Types ────────────────────────────────────────────────────────────────

export type TaskKind = "sync" | "backup" | "upload";

export type TaskStatus =
  | "pending"
  | "running"
  | "completed"
  | "failed"
  | "cancelled";

export interface BackgroundTask {
  id: string;
  kind: TaskKind;
  label: string;
  status: TaskStatus;
  progress: number | null;
  created_at: number;
  updated_at: number;
}

export interface TaskSnapshot {
  active_count: number;
  tasks: BackgroundTask[];
}

// ── Commands ─────────────────────────────────────────────────────────────

/** Start a new background task. Returns the task id. */
export async function startBackgroundTask(
  kind: TaskKind,
  label: string,
): Promise<string> {
  return invoke<string>("start_background_task", { kind, label });
}

/** Update progress (0.0–1.0) for a running task. */
export async function updateTaskProgress(
  taskId: string,
  progress: number,
): Promise<void> {
  return invoke("update_task_progress", { taskId, progress });
}

/** Mark a task as completed. */
export async function completeBackgroundTask(taskId: string): Promise<void> {
  return invoke("complete_background_task", { taskId });
}

/** Mark a task as failed. */
export async function failBackgroundTask(
  taskId: string,
  error: string,
): Promise<void> {
  return invoke("fail_background_task", { taskId, error });
}

/** Cancel a running/pending task. */
export async function cancelBackgroundTask(taskId: string): Promise<void> {
  return invoke("cancel_background_task", { taskId });
}

/** Get a snapshot of all tasks. */
export async function getTaskSnapshot(): Promise<TaskSnapshot> {
  return invoke<TaskSnapshot>("get_task_snapshot");
}
