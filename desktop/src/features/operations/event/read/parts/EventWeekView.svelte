<script lang="ts">
    import type { Event, EventDateParts } from "../../shared/types/event.type";
    import { t } from "$lib/utils/i18n";

    type WeekDayItem = EventDateParts & {
        label: string;
    };

    let {
        days = [],
        events = [],
        onSelect = (_event: Event) => {}
    } = $props<{
        days?: WeekDayItem[];
        events?: Event[];
        onSelect?: (event: Event) => void;
    }>();

    function getEventDateParts(event: Event) {
        const d = new Date(event.eventDate);
        return { day: d.getDate(), month: d.getMonth(), year: d.getFullYear() };
    }
</script>

<div class="week-view">
    {#each days as day}
        {@const dayEvents = events.filter((event: Event) => {
            const parts = getEventDateParts(event);
            return parts.day === day.day && parts.month === day.month && parts.year === day.year;
        })}

        <div class="week-column">
            <div class="column-header">
                <span class="day-label">{day.label}</span>
                <span class="day-number">{day.day}</span>
            </div>

            <div class="column-body">
                {#if dayEvents.length > 0}
                    {#each dayEvents as event (event.id)}
                        <button
                            class="event-card"
                            type="button"
                            onclick={() => onSelect(event)}
                        >
                            <span class="event-title">{event.title}</span>
                        </button>
                    {/each}
                {:else}
                    <div class="empty-column">{t('events.empty')}</div>
                {/if}
            </div>
        </div>
    {/each}
</div>

<style>
    .week-view {
        height: 100%;
        display: grid;
        grid-template-columns: repeat(7, minmax(0, 1fr));
    }

    .week-column {
        display: flex;
        flex-direction: column;
        border-right: 1px solid var(--glass-border);
    }

    .week-column:last-child {
        border-right: none;
    }

    .column-header {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        padding: 20px 12px;
        border-bottom: 1px solid var(--glass-border);
        background: rgba(0, 0, 0, 0.01);
    }

    .day-label {
        font-size: calc(10px*var(--text-scale));
        font-weight: 800;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: var(--text-dim);
    }

    .day-number {
        font-size: calc(18px*var(--text-scale));
        font-weight: 900;
        color: var(--text-main);
    }

    .column-body {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 12px;
        background-image: linear-gradient(var(--glass-border) 1px, transparent 1px);
        background-size: 100% 40px;
    }

    .event-card {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 10px;
        border-radius: 12px;
        text-align: left;
        background: var(--bg-window);
        border: 1px solid var(--glass-border);
        transition: all 0.2s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .event-card:hover {
        transform: translateY(-2px);
        border-color: var(--accent);
        box-shadow: var(--shadow-elevation-week);
    }

    .event-title {
        font-size: calc(11px*var(--text-scale));
        font-weight: 700;
        color: var(--text-main);
    }

    .empty-column {
        padding: 10px;
        border-radius: 12px;
        color: var(--text-dim);
        font-size: calc(12px*var(--text-scale));
        text-align: center;
        background: rgba(0, 0, 0, 0.02);
    }
</style>
