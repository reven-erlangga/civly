import { derived, get, writable } from "svelte/store";
import { t } from "$lib/utils/i18n";
import type { Event, EventDateParts, EventView, CreateEventInput, UpdateEventInput } from "../../shared/types/event.type";
import {
  fetchEvents,
  createEvent as createEventService,
  updateEvent as updateEventService,
} from "../../shared/services/event-repository.service";
import { uiState } from "$lib/stores/ui/ui.svelte";
import { resolveServerUrl } from "@shared/utils/server-url.util";
import { normalizeMonthYear, createInitialDate } from "../../shared/utils/event-format.util";
import { openConfirmDelete } from "../../remove/stores/remove-event.stores";

// --- Calendar UI State ---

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

  function openDayEventsForDay(day: number) {
    openDayEvents({
      day,
      month: get(currentMonth),
      year: get(currentYear),
    });
  }

  function openEditorForDay(day: number) {
    openEditor({
      day,
      month: get(currentMonth),
      year: get(currentYear),
    });
  }

  function editSelectedEvent() {
    const selected = get(selectedEvent);
    if (!selected) return;
    const d = new Date(selected.eventDate);
    openEditor(
      { day: d.getDate(), month: d.getMonth(), year: d.getFullYear() },
      selected,
    );
  }

  function deleteSelectedEvent() {
    const selected = get(selectedEvent);
    if (!selected) return;
    openConfirmDelete(selected);
  }

  async function saveEvent(input: CreateEventInput) {
    const selected = get(selectedEvent);
    if (selected) {
      await updateExistingEvent(selected.id, {
        title: input.title,
        description: input.description,
        eventDate: input.eventDate,
        projectId: input.projectId,
      });
    } else {
      await createNewEvent(input);
    }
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
      const serverUrl = resolveServerUrl();
      const month = get(currentMonth) + 1; // API uses 1-based
      const year = get(currentYear);
      const data = await fetchEvents(serverUrl, month, year);
      events.set(data);
    } catch (error: any) {
      errorMessage.set(error.message || t('event.loadFailed'));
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
      const serverUrl = resolveServerUrl();
      const created = await createEventService(serverUrl, input);
      events.update((current) => [...current, created]);
      closeEditor();
      return true;
    } catch (error: any) {
      errorMessage.set(error.message || t('event.createFailed'));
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
      const serverUrl = resolveServerUrl();
      const updated = await updateEventService(serverUrl, id, input);
      events.update((current) =>
        current.map((e) => (e.id === id ? updated : e)),
      );
      closeEditor();
      return true;
    } catch (error: any) {
      errorMessage.set(error.message || t('event.updateFailed'));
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
    openEditorForDay,
    closeEditor,
    openDetail,
    closeDetail,
    openDayEvents,
    openDayEventsForDay,
    closeDayEvents,
    clearSelection,
    editSelectedEvent,
    deleteSelectedEvent,
    saveEvent,

    // Data actions
    loadEvents,
    createNewEvent,
    updateExistingEvent,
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
