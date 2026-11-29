import { beforeEach, describe, expect, it } from "vitest";
import {
  _resetEventStore,
  deleteEventLocalRow,
  EVENT_STORE_KEY,
  listEventsLocal,
  saveEventLocalRow,
  saveEventSnapshotLocal,
} from "../local-event-store.util";

describe("local event store (browser fallback)", () => {
  beforeEach(() => {
    _resetEventStore();
  });

  it("starts empty", () => {
    expect(listEventsLocal()).toEqual([]);
  });

  it("saves a row with a generated id and snake_case fields", () => {
    const row = saveEventLocalRow({
      title: "Rapat",
      description: "Koordinasi",
      eventDate: "2026-07-02T09:00:00.000Z",
      projectId: "p1",
    });

    expect(row.id).toBeTruthy();
    expect(row.event_date).toBe("2026-07-02T09:00:00.000Z");
    expect(row.is_store).toBe(false);
    expect(listEventsLocal()).toHaveLength(1);
    expect(localStorage.getItem(EVENT_STORE_KEY)).toContain("Rapat");
  });

  it("keeps a client-provided id so local and backend rows match", () => {
    const row = saveEventLocalRow({
      id: "ev-123",
      title: "Rapat",
      eventDate: "2026-07-02T09:00:00.000Z",
    });
    expect(row.id).toBe("ev-123");
  });

  it("upserts when the same id is saved twice", () => {
    saveEventLocalRow({ id: "ev-1", title: "Awal", eventDate: "2026-07-02T09:00:00.000Z" });
    saveEventLocalRow({ id: "ev-1", title: "Revisi", eventDate: "2026-07-02T10:00:00.000Z" });

    const rows = listEventsLocal();
    expect(rows).toHaveLength(1);
    expect(rows[0].title).toBe("Revisi");
  });

  it("marks backend snapshots as stored", () => {
    saveEventSnapshotLocal({
      id: "ev-2",
      title: "Dari server",
      description: "",
      event_date: "2026-07-02T09:00:00.000Z",
      project_id: "p1",
      is_store: false,
    });

    expect(listEventsLocal()[0].is_store).toBe(true);
  });

  it("filters by month/year like list_events", () => {
    saveEventLocalRow({ title: "Juli", eventDate: "2026-07-02T09:00:00.000Z" });
    saveEventLocalRow({ title: "Agustus", eventDate: "2026-08-02T09:00:00.000Z" });

    expect(listEventsLocal(7, 2026).map((r) => r.title)).toEqual(["Juli"]);
    expect(listEventsLocal(8, 2026).map((r) => r.title)).toEqual(["Agustus"]);
    expect(listEventsLocal(0, 0)).toHaveLength(2);
  });

  it("deletes a row", () => {
    const row = saveEventLocalRow({ title: "Hapus", eventDate: "2026-07-02T09:00:00.000Z" });
    deleteEventLocalRow(row.id);
    expect(listEventsLocal()).toEqual([]);
  });

  it("survives corrupt storage", () => {
    localStorage.setItem(EVENT_STORE_KEY, "{not json");
    expect(listEventsLocal()).toEqual([]);
  });
});
