<script lang="ts">
    import { onMount } from "svelte";
    import EventCalendarHeader from "./parts/EventCalendarHeader.svelte";
    import EventDateSelectorModal from "./parts/EventDateSelectorModal.svelte";
    import EventDetailModal from "./parts/EventDetailModal.svelte";
    import EventDayEventsModal from "./parts/EventDayEventsModal.svelte";
    import EventDayView from "./parts/EventDayView.svelte";
    import CreateEvent from "../create/Index.svelte";
    import EditEvent from "../edit/Index.svelte";
    import RemoveEvent from "../remove/Index.svelte";
    import EventMonthGrid from "./parts/EventMonthGrid.svelte";
    import EventWeekView from "./parts/EventWeekView.svelte";
    import { eventStore } from "./stores/event.stores";
    import { getEventDateParts } from "../shared/utils/event-format.util";
    import { t } from "$lib/utils/i18n";

    const today = new Date();
    const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const monthNames = [
        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December",
    ];

    const currentMonth = eventStore.currentMonth;
    const currentYear = eventStore.currentYear;
    const currentView = eventStore.currentView;
    const selectedDate = eventStore.selectedDate;
    const selectedEvent = eventStore.selectedEvent;
    const showEditorModal = eventStore.showEditorModal;
    const showDetailModal = eventStore.showDetailModal;
    const showDayEventsModal = eventStore.showDayEventsModal;
    const showDateSelectorModal = eventStore.showDateSelectorModal;
    const monthEvents = eventStore.monthEvents;

    const daysInMonth = $derived(
        new Date($currentYear, $currentMonth + 1, 0).getDate(),
    );
    const startDay = $derived(
        new Date($currentYear, $currentMonth, 1).getDay(),
    );
    const adjustedStartDay = $derived(startDay === 0 ? 6 : startDay - 1);
    const isCurrentMonthToday = $derived(
        today.getMonth() === $currentMonth &&
            today.getFullYear() === $currentYear,
    );
    const headerTitle = $derived(
        `${monthNames[$currentMonth]} ${$currentYear}`,
    );

    const selectedDayEvents = $derived(
        $selectedDate
            ? $monthEvents.filter((event) => {
                  const parts = getEventDateParts(event);
                  return (
                      parts.day === $selectedDate.day &&
                      parts.month === $selectedDate.month &&
                      parts.year === $selectedDate.year
                  );
              })
            : [],
    );

    const focusedDay = $derived(
        isCurrentMonthToday ? today.getDate() : Math.min(1, daysInMonth),
    );

    const focusedDayEvents = $derived(
        $monthEvents.filter((event) => {
            const d = new Date(event.eventDate);
            return (
                d.getDate() === focusedDay &&
                d.getMonth() === $currentMonth &&
                d.getFullYear() === $currentYear
            );
        }),
    );

    const dayViewTitle = $derived(
        isCurrentMonthToday
            ? "Today's Schedule"
            : `${monthNames[$currentMonth]} ${focusedDay}`,
    );
    const dayViewSubtitle = $derived(
        `${monthNames[$currentMonth]} ${focusedDay}, ${$currentYear}`,
    );

    const weekViewDays = $derived.by(() => {
        const anchor = isCurrentMonthToday
            ? new Date(today)
            : new Date($currentYear, $currentMonth, 1);
        const dayIndex = anchor.getDay() === 0 ? 6 : anchor.getDay() - 1;
        const monday = new Date(anchor);
        monday.setDate(anchor.getDate() - dayIndex);

        return Array.from({ length: 7 }, (_, index) => {
            const current = new Date(monday);
            current.setDate(monday.getDate() + index);

            return {
                label: weekDays[index],
                day: current.getDate(),
                month: current.getMonth(),
                year: current.getFullYear(),
            };
        });
    });

    onMount(() => {
        eventStore.loadEvents();
    });
</script>

<div class="calendar-page">
    <EventCalendarHeader
        title={headerTitle}
        subtitle={t('events.subtitle')}
        {isCurrentMonthToday}
        currentView={$currentView}
        onOpenSelector={eventStore.openDateSelector}
        onPrevious={() => eventStore.shiftMonth(-1)}
        onToday={() =>
            eventStore.setMonthYear(today.getMonth(), today.getFullYear())}
        onNext={() => eventStore.shiftMonth(1)}
        onChangeView={eventStore.setView}
    />

    <div class="calendar-shell relative">
        {#if $currentView === "month"}
            <EventMonthGrid
                {weekDays}
                paddingDayCount={adjustedStartDay}
                {daysInMonth}
                currentMonth={$currentMonth}
                currentYear={$currentYear}
                todayDate={today.getDate()}
                {isCurrentMonthToday}
                events={$monthEvents}
                onCreate={eventStore.openEditorForDay}
                onSelect={eventStore.openDetail}
                onMore={eventStore.openDayEventsForDay}
            />
        {:else if $currentView === "week"}
            <EventWeekView
                days={weekViewDays}
                events={$monthEvents}
                onSelect={eventStore.openDetail}
            />
        {:else}
            <EventDayView
                title={dayViewTitle}
                subtitle={dayViewSubtitle}
                events={focusedDayEvents}
                onSelect={eventStore.openDetail}
            />
        {/if}
    </div>

    <EventDateSelectorModal
        open={$showDateSelectorModal}
        currentMonth={$currentMonth}
        currentYear={$currentYear}
        onClose={eventStore.closeDateSelector}
        onSelect={eventStore.setMonthYear}
    />

    <CreateEvent
        open={$showEditorModal && !$selectedEvent}
        selectedDate={$selectedDate}
        onClose={eventStore.closeEditor}
        onSave={eventStore.saveEvent}
    />

    <EditEvent
        open={$showEditorModal && Boolean($selectedEvent)}
        event={$selectedEvent}
        onClose={eventStore.closeEditor}
        onSave={eventStore.saveEvent}
    />

    <EventDetailModal
        open={$showDetailModal}
        event={$selectedEvent}
        onClose={eventStore.closeDetail}
        onEdit={eventStore.editSelectedEvent}
        onDelete={eventStore.deleteSelectedEvent}
    />

    <EventDayEventsModal
        open={$showDayEventsModal}
        selectedDate={$selectedDate}
        events={selectedDayEvents}
        onClose={eventStore.closeDayEvents}
        onSelect={eventStore.openDetail}
        onCreateNew={() => {
            if (!$selectedDate) return;
            eventStore.openEditor($selectedDate);
        }}
    />

    <RemoveEvent />
</div>

<style>
    .calendar-page {
        display: flex;
        flex-direction: column;
        gap: 32px;
        height: 100%;
    }

    .calendar-shell {
        flex: 1;
        overflow: hidden;
        border-radius: 20px;
        background: var(--bg-card);
        border: 1.5px solid var(--glass-border);
        min-height: 640px;
    }
</style>
