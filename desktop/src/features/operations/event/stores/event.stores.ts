import { derived, get, writable } from "svelte/store";
import type { Event, EventDateParts, EventView, CreateEventInput, UpdateEventInput } from "../types/event.type";
import {
  fetchEvents,
  createEvent as createEventService,
  updateEvent as updateEventService,
  deleteEvent as deleteEventService,
} from "../services/event-repository.service";
import { uiState } from "$lib/stores/ui.svelte";

// --- Calendar UI State ---

function normalizeMonthYear(month: number, year: number) {
  const date = new Date(year, month, 1);
  return {
    month: date.getMonth(),
    year: date.getFullYear(),
  };
}

function createInitialDate() {
  const now = new Date();
  return {
    month: now.getMonth(),
    year: now.getFullYear(),
  };
}

// --- Singleton Store ---

let instance: ReturnType<typeof createEventStoreInternal> | null = null;

function createEventStoreInternal() {
  // Data
  const events = writable<Event[]>([]);
  const isLoading = writable(false);
  const errorMessage = writable("");

  // Calendar navigation
  const initialDate = createInitialDate();
  const currentMonth = writable(initialDate.month);
  const currentYear = writable(initialDate.year);
  const currentView = writable<EventView>("month");

  // Selection & modals
  const selectedDate = writable<EventDateParts | null>(null);
  const selectedEvent = writable<Event | null>(null);
  const showEditorModal = writable(false);
  const showDetailModal = writable(false);
  const showDayEventsModal = writable(false);
  const showDateSelectorModal = writable(false);

  // Derived: events filtered to current month/year
  const monthEvents = derived(
    [events, currentMonth, currentYear],
    ([$events, $cm, $cy]) => {
      return $events.filter((e) => {
        const d = new Date(e.eventDate);
        return d.getMonth() === $cm && d.getFullYear() === $cy;
      });
    },
  );

  // --- Calendar Navigation ---

  function setMonthYear(month: number, year: number) {
    const next = normalizeMonthYear(month, year);
    currentMonth.set(next.month);
    currentYear.set(next.year);
  }

  function shiftMonth(offset: number) {
    const month = get(currentMonth);
    const year = get(currentYear);
    setMonthYear(month + offset, year);
  }

  function setView(view: EventView) {
    currentView.set(view);
  }

  // --- Modal Management ---

  function openDateSelector() {
    showDateSelectorModal.set(true);
  }

  function closeDateSelector() {
    showDateSelectorModal.set(false);
  }

  function openEditor(dateParts: EventDateParts, event: Event | null = null) {
    selectedDate.set(dateParts);
    selectedEvent.set(event);
    showEditorModal.set(true);
    showDetailModal.set(false);
    showDayEventsModal.set(false);
  }

  function closeEditor() {
    showEditorModal.set(false);
    selectedEvent.set(null);
  }

  function openDetail(event: Event) {
    const d = new Date(event.eventDate);
    selectedDate.set({
      day: d.getDate(),
      month: d.getMonth(),
      year: d.getFullYear(),
    });
    selectedEvent.set(event);
    showDetailModal.set(true);
    showEditorModal.set(false);
    showDayEventsModal.set(false);
  }

  function closeDetail() {
    showDetailModal.set(false);
  }

  function openDayEvents(dateParts: EventDateParts) {
    selectedDate.set(dateParts);
    showDayEventsModal.set(true);
    showEditorModal.set(false);
  }

  function closeDayEvents() {
    showDayEventsModal.set(false);
  }

  function clearSelection() {
    selectedDate.set(null);
    selectedEvent.set(null);
    showEditorModal.set(false);
    showDetailModal.set(false);
    showDayEventsModal.set(false);
    showDateSelectorModal.set(false);
  }

  // --- Data Management ---

  async function loadEvents() {
    isLoading.set(true);
    errorMessage.set("");
    try {
      const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
      const month = get(currentMonth) + 1; // API uses 1-based
      const year = get(currentYear);
      const data = await fetchEvents(serverUrl, month, year);
      events.set(data);
    } catch (error: any) {
      errorMessage.set(error.message || "Gagal memuat event.");
    } finally {
      isLoading.set(false);
    }
  }

  async function createNewEvent(
    input: CreateEventInput & { projectId?: string },
  ): Promise<boolean> {
    isLoading.set(true);
    errorMessage.set("");
    try {
      const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
      const created = await createEventService(serverUrl, input);
      events.update((current) => [...current, created]);
      closeEditor();
      return true;
    } catch (error: any) {
      errorMessage.set(error.message || "Gagal membuat event.");
      return false;
    } finally {
      isLoading.set(false);
    }
  }

  async function updateExistingEvent(
    id: string,
    input: UpdateEventInput,
  ): Promise<boolean> {
    isLoading.set(true);
    errorMessage.set("");
    try {
      const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
      const updated = await updateEventService(serverUrl, id, input);
      events.update((current) =>
        current.map((e) => (e.id === id ? updated : e)),
      );
      closeEditor();
      return true;
    } catch (error: any) {
      errorMessage.set(error.message || "Gagal memperbarui event.");
      return false;
    } finally {
      isLoading.set(false);
    }
  }

  async function deleteExistingEvent(id: string): Promise<boolean> {
    isLoading.set(true);
    errorMessage.set("");
    try {
      const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
      const deleted = await deleteEventService(serverUrl, id);
      if (deleted) {
        events.update((current) => current.filter((e) => e.id !== id));
        closeDetail();
      }
      return deleted;
    } catch (error: any) {
      errorMessage.set(error.message || "Gagal menghapus event.");
      return false;
    } finally {
      isLoading.set(false);
    }
  }

  return {
    // Data
    events,
    monthEvents,
    isLoading,
    errorMessage,

    // Calendar navigation
    currentMonth,
    currentYear,
    currentView,
    setMonthYear,
    shiftMonth,
    setView,

    // Selection & modals
    selectedDate,
    selectedEvent,
    showEditorModal,
    showDetailModal,
    showDayEventsModal,
    showDateSelectorModal,

    // Modal actions
    openDateSelector,
    closeDateSelector,
    openEditor,
    closeEditor,
    openDetail,
    closeDetail,
    openDayEvents,
    closeDayEvents,
    clearSelection,

    // Data actions
    loadEvents,
    createNewEvent,
    updateExistingEvent,
    deleteExistingEvent,
  };
}

export function createEventStore() {
  return (instance ??= createEventStoreInternal());
}

/** @internal Test helper to reset the singleton instance between tests. */
export function _resetTestInstance(): void {
  instance = null;
}

export const eventStore = createEventStore();
