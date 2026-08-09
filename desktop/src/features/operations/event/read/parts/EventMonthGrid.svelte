<script lang="ts">
    import type { Event } from "../../shared/types/event.type";
import { Plus } from "@lucide/svelte";

    let {
        weekDays = [],
        paddingDayCount = 0,
        daysInMonth = 30,
        currentMonth = 0,
        currentYear = 2026,
        todayDate = 1,
        isCurrentMonthToday = false,
        events = [],
        onCreate = (_day: number) => {},
        onSelect = (_event: Event) => {},
        onMore = (_day: number) => {}
    } = $props<{
        weekDays?: string[];
        paddingDayCount?: number;
        daysInMonth?: number;
        currentMonth?: number;
        currentYear?: number;
        todayDate?: number;
        isCurrentMonthToday?: boolean;
        events?: Event[];
        onCreate?: (day: number) => void;
        onSelect?: (event: Event) => void;
        onMore?: (day: number) => void;
    }>();

    const days = $derived(Array.from({ length: daysInMonth }, (_, index) => index + 1));
    const paddingDays = $derived(Array.from({ length: paddingDayCount }, (_, index) => index));

    function getEventDateParts(event: Event) {
        const d = new Date(event.eventDate);
        return { day: d.getDate(), month: d.getMonth(), year: d.getFullYear() };
    }
</script>

<div class="calendar-grid">
    {#each weekDays as day}
        <div class="weekday">{day}</div>
    {/each}

    {#each paddingDays as _}
        <div class="day-cell is-muted"></div>
    {/each}

    {#each days as day}
        {@const isToday = isCurrentMonthToday && todayDate === day}
        {@const dayEvents = events.filter((event: Event) => {
            const parts = getEventDateParts(event);
            return parts.day === day && parts.month === currentMonth && parts.year === currentYear;
        })}
        {@const visibleEvents = dayEvents.slice(0, 2)}
        {@const moreCount = dayEvents.length - visibleEvents.length}

        <div class="day-cell" class:is-today={isToday} role="presentation" onclick={() => onCreate(day)}>
            <span class="cell-header">
                <span class="day-number">{day}</span>
                <span class="quick-add">
                    <Plus size={12} stroke-width={3} />
                </span>
            </span>

            <span class="event-stack">
                {#each visibleEvents as event (event.id)}
                    <button
                        class="event-pill"
                        type="button"
                        title={event.title}
                        onclick={(clickEvent) => {
                            clickEvent.stopPropagation();
                            onSelect(event);
                        }}
                    >
                        {event.title}
                    </button>
                {/each}

                {#if moreCount > 0}
                    <button
                        class="more-label"
                        type="button"
                        onclick={(clickEvent) => {
                            clickEvent.stopPropagation();
                            onMore(day);
                        }}
                    >
                        +{moreCount} more
                    </button>
                {/if}
            </span>
        </div>
    {/each}
</div>

<style>
    .calendar-grid {
        height: 100%;
        display: grid;
        grid-template-columns: repeat(7, minmax(0, 1fr));
        align-content: start;
    }

    .weekday {
        padding: 16px;
        text-align: center;
        font-size: calc(11px*var(--text-scale));
        font-weight: 800;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: var(--text-dim);
        border-bottom: 1px solid var(--glass-border);
        background: rgba(0, 0, 0, 0.01);
    }

    .day-cell {
        min-height: 128px;
        padding: 12px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        text-align: left;
        border-right: 1px solid var(--glass-border);
        border-bottom: 1px solid var(--glass-border);
        background: transparent;
        transition: all 0.2s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .day-cell:nth-child(7n) {
        border-right: none;
    }

    .day-cell:hover:not(.is-muted) {
        background: rgba(0, 0, 0, 0.02);
    }

    .day-cell.is-muted {
        opacity: 0.2;
        background: rgba(0, 0, 0, 0.02);
    }

    .day-cell.is-today {
        background: var(--accent-dim);
    }

    .cell-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
    }

    .day-number {
        font-size: calc(13px*var(--text-scale));
        font-weight: 700;
        color: var(--text-dim);
    }

    .is-today .day-number {
        width: 24px;
        height: 24px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
        background: var(--accent);
        color: #fff;
    }

    .quick-add {
        width: 20px;
        height: 20px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 6px;
        color: var(--text-dim);
        opacity: 0;
        transition: all 0.2s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .day-cell:hover .quick-add {
        opacity: 1;
    }

    .event-stack {
        display: flex;
        flex-direction: column;
        gap: 4px;
    }

    .event-pill,
    .more-label {
        width: 100%;
        text-align: left;
        border-radius: 8px;
        font-size: calc(10px*var(--text-scale));
        font-weight: 700;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .event-pill {
        padding: 4px 8px;
        background: var(--bg-window);
        border: 1px solid var(--glass-border);
        color: var(--text-main);
    }

    .event-pill:hover {
        border-color: var(--accent);
        background: var(--accent-dim);
        color: var(--accent);
    }

    .more-label {
        padding: 4px 8px;
        color: var(--text-dim);
    }

    .more-label:hover {
        color: var(--text-main);
        background: var(--bg-card);
    }
</style>
