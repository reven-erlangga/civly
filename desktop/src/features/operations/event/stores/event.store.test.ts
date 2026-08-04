import { describe, it, expect, vi, beforeEach } from "vitest";
import { get } from "svelte/store";

const mockFetchEvents = vi.hoisted(() => vi.fn());
const mockCreateEvent = vi.hoisted(() => vi.fn());
const mockUpdateEvent = vi.hoisted(() => vi.fn());
const mockDeleteEvent = vi.hoisted(() => vi.fn());

vi.mock("@shared/utils/sync.util", () => ({
  formatGraphqlUrl: (url: string) => `${url}/graphql`,
  getDeviceHeaders: () => Promise.resolve({ "X-Device": "test" }),
}));

vi.mock("@tauri-apps/api/core", () => ({
  invoke: (...args: any[]) => vi.fn()(...args),
}));

vi.mock("../services/event-repository.service", () => ({
  fetchEvents: (...args: any[]) => mockFetchEvents(...args),
  createEvent: (...args: any[]) => mockCreateEvent(...args),
  updateEvent: (...args: any[]) => mockUpdateEvent(...args),
  deleteEvent: (...args: any[]) => mockDeleteEvent(...args),
}));

vi.mock("$lib/stores/ui.svelte", () => ({
  uiState: { serverUrl: "http://test:8000" },
}));

import { createEventStore, _resetTestInstance } from "./event.stores";
import type { Event, EventDateParts, EventView } from "../types/event.type";

// ── Helpers ──────────────────────────────────────────────────────

const FAKE_NOW = new Date(2025, 5, 15); // June 15, 2025

function makeEvent(overrides: Partial<Event> = {}): Event {
  return {
    id: "1",
    title: "Test Event",
    description: "A test event",
    eventDate: new Date(2025, 5, 10).toISOString(),
    ...overrides,
  };
}

function makeDateParts(overrides: Partial<EventDateParts> = {}): EventDateParts {
  return {
    day: 10,
    month: 5,
    year: 2025,
    ...overrides,
  };
}

// ── Suite ────────────────────────────────────────────────────────

describe("EventStore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    _resetTestInstance();
    vi.setSystemTime(FAKE_NOW);
  });

  // ── Singleton ──────────────────────────────────────────────
  describe("singleton", () => {
    it("returns the same instance on multiple calls", () => {
      const store1 = createEventStore();
      const store2 = createEventStore();
      expect(store1).toBe(store2);
    });

    it("_resetTestInstance allows a fresh instance", () => {
      const store1 = createEventStore();
      _resetTestInstance();
      const store2 = createEventStore();
      expect(store1).not.toBe(store2);
    });
  });

  // ── Initial state ──────────────────────────────────────────
  describe("initial state", () => {
    it("initializes events as empty array", () => {
      const store = createEventStore();
      expect(get(store.events)).toEqual([]);
    });

    it("initializes isLoading as false", () => {
      const store = createEventStore();
      expect(get(store.isLoading)).toBe(false);
    });

    it("initializes errorMessage as empty string", () => {
      const store = createEventStore();
      expect(get(store.errorMessage)).toBe("");
    });

    it("initializes currentMonth from now", () => {
      const store = createEventStore();
      expect(get(store.currentMonth)).toBe(5); // June
    });

    it("initializes currentYear from now", () => {
      const store = createEventStore();
      expect(get(store.currentYear)).toBe(2025);
    });

    it("initializes currentView as 'month'", () => {
      const store = createEventStore();
      expect(get(store.currentView)).toBe("month");
    });

    it("initializes selectedDate as null", () => {
      const store = createEventStore();
      expect(get(store.selectedDate)).toBeNull();
    });

    it("initializes selectedEvent as null", () => {
      const store = createEventStore();
      expect(get(store.selectedEvent)).toBeNull();
    });

    it("initializes showEditorModal as false", () => {
      const store = createEventStore();
      expect(get(store.showEditorModal)).toBe(false);
    });

    it("initializes showDetailModal as false", () => {
      const store = createEventStore();
      expect(get(store.showDetailModal)).toBe(false);
    });

    it("initializes showDayEventsModal as false", () => {
      const store = createEventStore();
      expect(get(store.showDayEventsModal)).toBe(false);
    });

    it("initializes showDateSelectorModal as false", () => {
      const store = createEventStore();
      expect(get(store.showDateSelectorModal)).toBe(false);
    });
  });

  // ── setMonthYear ───────────────────────────────────────────
  describe("setMonthYear", () => {
    it("updates month and year", () => {
      const store = createEventStore();
      store.setMonthYear(0, 2026); // January 2026
      expect(get(store.currentMonth)).toBe(0);
      expect(get(store.currentYear)).toBe(2026);
    });

    it("normalizes overflow month (month 12 -> January next year)", () => {
      const store = createEventStore();
      store.setMonthYear(12, 2025);
      expect(get(store.currentMonth)).toBe(0); // January
      expect(get(store.currentYear)).toBe(2026);
    });

    it("normalizes underflow month (month -1 -> December previous year)", () => {
      const store = createEventStore();
      store.setMonthYear(-1, 2025);
      expect(get(store.currentMonth)).toBe(11); // December
      expect(get(store.currentYear)).toBe(2024);
    });
  });

  // ── shiftMonth ─────────────────────────────────────────────
  describe("shiftMonth", () => {
    it("shifts month forward by 1", () => {
      const store = createEventStore();
      store.shiftMonth(1);
      expect(get(store.currentMonth)).toBe(6); // July
      expect(get(store.currentYear)).toBe(2025);
    });

    it("shifts month backward by -1", () => {
      const store = createEventStore();
      store.shiftMonth(-1);
      expect(get(store.currentMonth)).toBe(4); // May
      expect(get(store.currentYear)).toBe(2025);
    });

    it("wraps year when shifting forward from December", () => {
      const store = createEventStore();
      store.setMonthYear(11, 2025); // December 2025
      store.shiftMonth(1);
      expect(get(store.currentMonth)).toBe(0); // January
      expect(get(store.currentYear)).toBe(2026);
    });

    it("wraps year when shifting backward from January", () => {
      const store = createEventStore();
      store.setMonthYear(0, 2025); // January 2025
      store.shiftMonth(-1);
      expect(get(store.currentMonth)).toBe(11); // December
      expect(get(store.currentYear)).toBe(2024);
    });
  });

  // ── setView ────────────────────────────────────────────────
  describe("setView", () => {
    it("sets view to week", () => {
      const store = createEventStore();
      store.setView("week");
      expect(get(store.currentView)).toBe("week");
    });

    it("sets view to day", () => {
      const store = createEventStore();
      store.setView("day");
      expect(get(store.currentView)).toBe("day");
    });

    it("sets view back to month", () => {
      const store = createEventStore();
      store.setView("week");
      store.setView("month");
      expect(get(store.currentView)).toBe("month");
    });
  });

  // ── openDateSelector / closeDateSelector ───────────────────
  describe("openDateSelector / closeDateSelector", () => {
    it("openDateSelector sets showDateSelectorModal to true", () => {
      const store = createEventStore();
      store.openDateSelector();
      expect(get(store.showDateSelectorModal)).toBe(true);
    });

    it("closeDateSelector sets showDateSelectorModal to false", () => {
      const store = createEventStore();
      store.openDateSelector();
      store.closeDateSelector();
      expect(get(store.showDateSelectorModal)).toBe(false);
    });
  });

  // ── openEditor / closeEditor ───────────────────────────────
  describe("openEditor / closeEditor", () => {
    it("openEditor sets selectedDate, opens editor, closes other modals", () => {
      const store = createEventStore();
      const dateParts = makeDateParts();

      store.openEditor(dateParts);

      expect(get(store.selectedDate)).toEqual(dateParts);
      expect(get(store.selectedEvent)).toBeNull();
      expect(get(store.showEditorModal)).toBe(true);
      expect(get(store.showDetailModal)).toBe(false);
      expect(get(store.showDayEventsModal)).toBe(false);
    });

    it("openEditor with event sets selectedEvent", () => {
      const store = createEventStore();
      const dateParts = makeDateParts();
      const event = makeEvent();

      store.openEditor(dateParts, event);

      expect(get(store.selectedDate)).toEqual(dateParts);
      expect(get(store.selectedEvent)).toEqual(event);
      expect(get(store.showEditorModal)).toBe(true);
    });

    it("closeEditor resets showEditorModal and selectedEvent", () => {
      const store = createEventStore();
      const dateParts = makeDateParts();
      const event = makeEvent();

      store.openEditor(dateParts, event);
      store.closeEditor();

      expect(get(store.showEditorModal)).toBe(false);
      expect(get(store.selectedEvent)).toBeNull();
      // selectedDate should remain unchanged
      expect(get(store.selectedDate)).toEqual(dateParts);
    });
  });

  // ── openDetail / closeDetail ───────────────────────────────
  describe("openDetail / closeDetail", () => {
    it("openDetail sets selectedDate from eventDate and shows detail modal", () => {
      const store = createEventStore();
      const event = makeEvent({
        eventDate: new Date(2025, 7, 20).toISOString(), // August 20, 2025
      });

      store.openDetail(event);

      expect(get(store.selectedDate)).toEqual({ day: 20, month: 7, year: 2025 });
      expect(get(store.selectedEvent)).toEqual(event);
      expect(get(store.showDetailModal)).toBe(true);
      expect(get(store.showEditorModal)).toBe(false);
      expect(get(store.showDayEventsModal)).toBe(false);
    });

    it("closeDetail sets showDetailModal to false", () => {
      const store = createEventStore();
      store.openDetail(makeEvent());
      store.closeDetail();
      expect(get(store.showDetailModal)).toBe(false);
    });
  });

  // ── openDayEvents / closeDayEvents ─────────────────────────
  describe("openDayEvents / closeDayEvents", () => {
    it("openDayEvents sets selectedDate and shows day events modal", () => {
      const store = createEventStore();
      const dateParts = makeDateParts();

      store.openDayEvents(dateParts);

      expect(get(store.selectedDate)).toEqual(dateParts);
      expect(get(store.showDayEventsModal)).toBe(true);
      expect(get(store.showEditorModal)).toBe(false);
    });

    it("closeDayEvents sets showDayEventsModal to false", () => {
      const store = createEventStore();
      store.openDayEvents(makeDateParts());
      store.closeDayEvents();
      expect(get(store.showDayEventsModal)).toBe(false);
    });
  });

  // ── clearSelection ─────────────────────────────────────────
  describe("clearSelection", () => {
    it("resets all selection and modal state", () => {
      const store = createEventStore();
      store.openEditor(makeDateParts(), makeEvent());
      store.openDetail(makeEvent());
      store.openDayEvents(makeDateParts());
      store.openDateSelector();

      store.clearSelection();

      expect(get(store.selectedDate)).toBeNull();
      expect(get(store.selectedEvent)).toBeNull();
      expect(get(store.showEditorModal)).toBe(false);
      expect(get(store.showDetailModal)).toBe(false);
      expect(get(store.showDayEventsModal)).toBe(false);
      expect(get(store.showDateSelectorModal)).toBe(false);
    });
  });

  // ── loadEvents ─────────────────────────────────────────────
  describe("loadEvents", () => {
    it("sets loading, fetches events, updates store", async () => {
      const store = createEventStore();
      const events = [makeEvent({ id: "1", title: "Event 1" }), makeEvent({ id: "2", title: "Event 2" })];
      mockFetchEvents.mockResolvedValue(events);

      const promise = store.loadEvents();

      // Loading state immediately
      expect(get(store.isLoading)).toBe(true);
      expect(get(store.errorMessage)).toBe("");

      await promise;

      expect(mockFetchEvents).toHaveBeenCalledWith("http://test:8000", 6, 2025); // month+1 = 6
      expect(get(store.events)).toEqual(events);
      expect(get(store.isLoading)).toBe(false);
    });

    it("handles fetch error gracefully", async () => {
      const store = createEventStore();
      mockFetchEvents.mockRejectedValue(new Error("Network error"));

      await store.loadEvents();

      expect(get(store.isLoading)).toBe(false);
      expect(get(store.errorMessage)).toBe("Network error");
    });

    it("uses fallback message when error has no message", async () => {
      const store = createEventStore();
      mockFetchEvents.mockRejectedValue({});

      await store.loadEvents();

      expect(get(store.errorMessage)).toBe("Gagal memuat event.");
      expect(get(store.isLoading)).toBe(false);
    });
  });

  // ── createNewEvent ─────────────────────────────────────────
  describe("createNewEvent", () => {
    it("creates event, updates list, closes editor, returns true", async () => {
      const store = createEventStore();
      const input = { title: "New Event", eventDate: new Date(2025, 5, 20).toISOString() };
      const created = makeEvent({ id: "new-1", title: "New Event" });
      mockCreateEvent.mockResolvedValue(created);

      const result = await store.createNewEvent(input);

      expect(result).toBe(true);
      expect(mockCreateEvent).toHaveBeenCalledWith("http://test:8000", input);
      expect(get(store.events)).toContainEqual(created);
      expect(get(store.showEditorModal)).toBe(false);
      expect(get(store.selectedEvent)).toBeNull();
    });

    it("returns false and sets error on failure", async () => {
      const store = createEventStore();
      mockCreateEvent.mockRejectedValue(new Error("Creation failed"));

      const result = await store.createNewEvent({ title: "Fail", eventDate: new Date().toISOString() });

      expect(result).toBe(false);
      expect(get(store.errorMessage)).toBe("Creation failed");
    });

    it("uses fallback error message when error has no message", async () => {
      const store = createEventStore();
      mockCreateEvent.mockRejectedValue({});

      const result = await store.createNewEvent({ title: "Fail", eventDate: new Date().toISOString() });

      expect(result).toBe(false);
      expect(get(store.errorMessage)).toBe("Gagal membuat event.");
    });

    it("sets loading state during creation", async () => {
      const store = createEventStore();
      mockCreateEvent.mockImplementation(() => new Promise(() => {})); // Never resolves

      store.createNewEvent({ title: "Slow", eventDate: new Date().toISOString() });

      expect(get(store.isLoading)).toBe(true);
    });
  });

  // ── updateExistingEvent ─────────────────────────────────────
  describe("updateExistingEvent", () => {
    it("updates the matching event in the list and closes editor", async () => {
      const store = createEventStore();
      const existing = makeEvent({ id: "ev-1", title: "Before" });
      store.events.set([existing]);

      const updated = makeEvent({ id: "ev-1", title: "After" });
      mockUpdateEvent.mockResolvedValue(updated);

      const result = await store.updateExistingEvent("ev-1", { title: "After" });

      expect(result).toBe(true);
      expect(mockUpdateEvent).toHaveBeenCalledWith("http://test:8000", "ev-1", { title: "After" });
      const list = get(store.events);
      expect(list).toHaveLength(1);
      expect(list[0].title).toBe("After");
      expect(get(store.showEditorModal)).toBe(false);
    });

    it("returns false and sets error on failure", async () => {
      const store = createEventStore();
      mockUpdateEvent.mockRejectedValue(new Error("Update failed"));

      const result = await store.updateExistingEvent("ev-1", { title: "x" });

      expect(result).toBe(false);
      expect(get(store.errorMessage)).toBe("Update failed");
    });
  });

  // ── deleteExistingEvent ─────────────────────────────────────
  describe("deleteExistingEvent", () => {
    it("removes the event from the list and closes detail", async () => {
      const store = createEventStore();
      const existing = makeEvent({ id: "ev-1", title: "Del" });
      store.events.set([existing, makeEvent({ id: "ev-2", title: "Keep" })]);
      mockDeleteEvent.mockResolvedValue(true);

      const result = await store.deleteExistingEvent("ev-1");

      expect(result).toBe(true);
      expect(mockDeleteEvent).toHaveBeenCalledWith("http://test:8000", "ev-1");
      const list = get(store.events);
      expect(list).toHaveLength(1);
      expect(list[0].id).toBe("ev-2");
      expect(get(store.showDetailModal)).toBe(false);
    });

    it("does not remove the event when delete fails", async () => {
      const store = createEventStore();
      store.events.set([makeEvent({ id: "ev-1", title: "Del" })]);
      mockDeleteEvent.mockResolvedValue(false);

      const result = await store.deleteExistingEvent("ev-1");

      expect(result).toBe(false);
      expect(get(store.events)).toHaveLength(1);
    });
  });

  // ── monthEvents derived store ──────────────────────────────
  describe("monthEvents derived store", () => {
    it("filters events by current month and year", () => {
      const store = createEventStore();
      const juneEvent = makeEvent({ id: "1", title: "June Event", eventDate: new Date(2025, 5, 10).toISOString() });
      const julyEvent = makeEvent({ id: "2", title: "July Event", eventDate: new Date(2025, 6, 10).toISOString() });
      const nextYearEvent = makeEvent({ id: "3", title: "Next Year", eventDate: new Date(2026, 5, 10).toISOString() });

      // Simulate adding events via the writable store
      const storeInternal = createEventStore();
      storeInternal.events.set([juneEvent, julyEvent, nextYearEvent]);

      // Current month is June (5)
      const filtered = get(storeInternal.monthEvents);
      expect(filtered).toHaveLength(1);
      expect(filtered[0].id).toBe("1");
      expect(filtered[0].title).toBe("June Event");
    });

    it("reactively updates when month changes", () => {
      const store = createEventStore();
      const juneEvent = makeEvent({ id: "1", title: "June Event", eventDate: new Date(2025, 5, 10).toISOString() });
      const julyEvent = makeEvent({ id: "2", title: "July Event", eventDate: new Date(2025, 6, 10).toISOString() });

      store.events.set([juneEvent, julyEvent]);

      // June
      expect(get(store.monthEvents)).toHaveLength(1);
      expect(get(store.monthEvents)[0].id).toBe("1");

      // Switch to July
      store.setMonthYear(6, 2025);
      const filtered = get(store.monthEvents);
      expect(filtered).toHaveLength(1);
      expect(filtered[0].id).toBe("2");
    });

    it("returns empty when no events match the month", () => {
      const store = createEventStore();
      const event = makeEvent({ eventDate: new Date(2025, 5, 10).toISOString() });
      store.events.set([event]);

      store.setMonthYear(0, 2025); // January
      expect(get(store.monthEvents)).toHaveLength(0);
    });
  });

  // ── Singleton shared state ─────────────────────────────────
  describe("singleton shared state", () => {
    it("shares state across multiple calls", () => {
      const storeA = createEventStore();
      const storeB = createEventStore();

      storeA.events.set([makeEvent({ id: "s1", title: "Shared" })]);

      expect(get(storeB.events)).toHaveLength(1);
      expect(get(storeB.events)[0].id).toBe("s1");
    });
  });
});
