/**
 * Browser fallback for the local `events` table.
 *
 * Desktop keeps events in SQLite (`list_events` / `save_event` / `delete_event`).
 * A plain browser has no Tauri IPC, so the calendar used to render an empty
 * list — events created from the procurement detail never showed up.
 *
 * Rows are stored snake_case so `mapLocalEvent` in the repository can consume
 * them unchanged.
 */
import { isTauriRuntime } from "@shared/utils/runtime.util";

export const EVENT_STORE_KEY = "civly_local_events";

export { isTauriRuntime };

export interface StoredEventRow {
  id: string;
  title: string;
  description?: string;
  event_date: string;
  project_id?: string;
  is_store: boolean;
  created_at?: string;
}

function readAll(): StoredEventRow[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(EVENT_STORE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as StoredEventRow[]) : [];
  } catch {
    return [];
  }
}

function writeAll(rows: StoredEventRow[]): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(EVENT_STORE_KEY, JSON.stringify(rows));
  } catch {
    // Quota / private mode: non-fatal, same contract as the company fallback.
  }
}

export function newEventId(): string {
  try {
    const uuid = globalThis.crypto?.randomUUID?.();
    if (uuid) return uuid;
  } catch {}
  return `ev-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

/** List local rows, optionally scoped to a month/year like `list_events`. */
export function listEventsLocal(month?: number, year?: number): StoredEventRow[] {
  const rows = readAll();
  if (!month || !year || month <= 0 || year <= 0) return rows;
  return rows.filter((row) => {
    const date = new Date(row.event_date);
    if (Number.isNaN(date.getTime())) return false;
    return date.getMonth() + 1 === month && date.getFullYear() === year;
  });
}

/** Upsert from the local create/update path (`save_event`). */
export function saveEventLocalRow(input: {
  id?: string;
  title: string;
  description?: string;
  eventDate: string;
  projectId?: string;
}): StoredEventRow {
  const rows = readAll();
  const id = input.id || newEventId();
  const row: StoredEventRow = {
    id,
    title: input.title,
    description: input.description ?? "",
    event_date: input.eventDate,
    project_id: input.projectId ?? "",
    is_store: false,
    created_at: new Date().toISOString(),
  };
  const index = rows.findIndex((entry) => entry.id === id);
  if (index === -1) rows.push(row);
  else rows[index] = { ...rows[index], ...row, is_store: rows[index].is_store };
  writeAll(rows);
  return row;
}

/** Upsert a backend copy (`save_event_sync`), marking it as stored. */
export function saveEventSnapshotLocal(row: StoredEventRow): void {
  const rows = readAll();
  const snapshot: StoredEventRow = { ...row, is_store: true };
  const index = rows.findIndex((entry) => entry.id === row.id);
  if (index === -1) rows.push(snapshot);
  else rows[index] = snapshot;
  writeAll(rows);
}

export function deleteEventLocalRow(id: string): void {
  writeAll(readAll().filter((row) => row.id !== id));
}

/** @internal Test helper to reset the store between tests. */
export function _resetEventStore(): void {
  if (typeof localStorage !== "undefined") {
    localStorage.removeItem(EVENT_STORE_KEY);
  }
}
