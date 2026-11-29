import { beforeEach, describe, expect, it, vi } from "vitest";
import { projectsState } from "$lib/stores/projects/projects.svelte";
import { ensureEventsMirrored, submitEventLocal } from "../procurement-events.stores";
import {
  _resetEventStore,
  listEventsLocal,
  saveEventLocalRow,
} from "@features/operations/event/shared/services/local-event-store.util";

vi.mock("@shared/utils/sync.util", async () => {
  const actual = await vi.importActual<any>("@shared/utils/sync.util");
  return {
    ...actual,
    saveLocalOnly: vi.fn().mockResolvedValue(undefined),
  };
});

function seedProject(events: any[] = []) {
  projectsState.projects = [
    {
      id: "p1",
      name: "Pengadaan Uji",
      companyId: "c1",
      company: "PT Uji",
      description: "",
      status: "In Progress",
      priority: "Medium",
      dueDate: "-",
      budget: "Rp 0",
      manager: {
        name: "-",
        avatar: "",
        role: "-",
        email: "",
        phone: "",
        nip: "",
        department: "",
      },
      tasks: [],
      assets: [],
      files: [],
      activities: [],
      events,
    } as any,
  ];
}

describe("procurement events → calendar mirror", () => {
  beforeEach(() => {
    _resetEventStore();
    seedProject();
  });

  it("backfills existing procurement events into the calendar store", async () => {
    seedProject([
      {
        id: "EV-1",
        title: "Rapat Koordinasi",
        day: 2,
        month: 7,
        year: 2026,
        startTime: "09:30",
        description: "Bahas progres",
        location: "Ruang 1",
      },
    ]);

    await ensureEventsMirrored("p1");

    const rows = listEventsLocal();
    expect(rows).toHaveLength(1);
    expect(rows[0].title).toBe("Rapat Koordinasi");
    expect(rows[0].project_id).toBe("p1");
    expect(rows[0].event_date).toContain("2026-07-02");
    expect(rows[0].description).toContain("Lokasi: Ruang 1");
    // The mirror id is persisted on the procurement event for later updates.
    expect(projectsState.projects[0].events?.[0].calendarEventId).toBeTruthy();
  });

  it("is idempotent", async () => {
    seedProject([{ id: "EV-1", title: "Rapat", day: 2, month: 7, year: 2026, startTime: "09:00" }]);

    await ensureEventsMirrored("p1");
    await ensureEventsMirrored("p1");

    expect(listEventsLocal()).toHaveLength(1);
  });

  it("mirrors a newly created procurement event", async () => {
    const ok = await submitEventLocal(
      "p1",
      {
        title: "Site Visit",
        dateStr: "2026-08-15",
        time: "08:00",
        desc: "Cek lokasi",
        location: "Lokasi proyek",
      },
      null,
    );

    expect(ok).toBe(true);
    const rows = listEventsLocal();
    expect(rows).toHaveLength(1);
    expect(rows[0].title).toBe("Site Visit");
    expect(rows[0].event_date).toContain("2026-08-15");
  });

  it("updates the mirrored event instead of duplicating it", async () => {
    seedProject([{ id: "EV-1", title: "Rapat", day: 2, month: 7, year: 2026, startTime: "09:00" }]);
    await ensureEventsMirrored("p1");

    const ok = await submitEventLocal(
      "p1",
      {
        title: "Rapat (revisi)",
        dateStr: "2026-07-03",
        time: "10:00",
        desc: "",
        location: "",
      },
      { id: "EV-1" },
    );

    expect(ok).toBe(true);
    const rows = listEventsLocal();
    expect(rows).toHaveLength(1);
    expect(rows[0].title).toBe("Rapat (revisi)");
    expect(rows[0].event_date).toContain("2026-07-03");
  });

  it("repairs a stale calendar copy when the event date changed", async () => {
    // The procurement event was moved to the 30th, but the calendar row still
    // holds the old (29 Nov) date — the classic "agenda 30, calendar 29" bug.
    seedProject([
      {
        id: "EV-1",
        title: "Kunjungan",
        day: 30,
        month: 11,
        year: 2026,
        startTime: "15:00",
        calendarEventId: "cal-1",
      },
    ]);
    saveEventLocalRow({
      id: "cal-1",
      title: "Kunjungan",
      description: "",
      eventDate: "2026-11-29T08:00:00.000Z",
      projectId: "p1",
    } as any);

    await ensureEventsMirrored("p1");

    const rows = listEventsLocal();
    expect(rows).toHaveLength(1);
    expect(new Date(rows[0].event_date).getDate()).toBe(30);
  });
});
