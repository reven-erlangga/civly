<script lang="ts">
    import type { Event } from "../../shared/types/event.type";
    import { t } from "$lib/utils/i18n";

    let {
        title = "",
        subtitle = "",
        events = [],
        onSelect = (_event: Event) => {}
    } = $props<{
        title?: string;
        subtitle?: string;
        events?: Event[];
        onSelect?: (event: Event) => void;
    }>();

    const hours = Array.from({ length: 12 }, (_, index) => index + 8);
</script>

<div class="day-view">
    <div class="time-sidebar">
        {#each hours as hour}
            <div class="hour-marker">{hour}:00</div>
        {/each}
    </div>

    <div class="schedule-shell">
        <div class="schedule-header">
            <h2>{title}</h2>
            <span>{subtitle}</span>
        </div>

        <div class="schedule-body">
            <div class="slot-grid">
                {#each hours as _}
                    <div class="slot-row"></div>
                {/each}
            </div>

            {#if events.length > 0}
                {#each events as event, index (event.id)}
                    <button
                        class="event-float"
                        type="button"
                        style={`top: ${100 + index * 98}px; height: 80px;`}
                        onclick={() => onSelect(event)}
                    >
                        <span class="event-title">{event.title}</span>
                    </button>
                {/each}
            {:else}
                <div class="empty-day">{t('events.emptyDay')}</div>
            {/if}
        </div>
    </div>
</div>

<style>
    .day-view {
        height: 100%;
        display: flex;
    }

    .time-sidebar {
        width: 80px;
        display: flex;
        flex-direction: column;
        padding-top: 80px;
        border-right: 1px solid var(--glass-border);
    }

    .hour-marker {
        height: 100px;
        padding: 0 12px;
        text-align: right;
        font-size: calc(10px*var(--text-scale));
        font-weight: 800;
        color: var(--text-dim);
    }

    .schedule-shell {
        flex: 1;
        display: flex;
        flex-direction: column;
    }

    .schedule-header {
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 30px 32px;
        border-bottom: 1px solid var(--glass-border);
    }

    .schedule-header h2 {
        margin: 0;
        font-size: calc(24px*var(--text-scale));
        font-weight: 800;
        letter-spacing: -0.02em;
    }

    .schedule-header span {
        color: var(--text-dim);
        font-size: calc(14px*var(--text-scale));
    }

    .schedule-body {
        position: relative;
        flex: 1;
        overflow-y: auto;
        padding: 0 32px;
    }

    .slot-grid {
        display: flex;
        flex-direction: column;
    }

    .slot-row {
        height: 100px;
        border-bottom: 1px dashed var(--glass-border);
    }

    .event-float {
        position: absolute;
        left: 32px;
        right: 32px;
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 16px;
        border-radius: 16px;
        text-align: left;
        background: var(--bg-window);
        border: 1px solid var(--glass-border);
        transition: all 0.2s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .event-float:hover {
        transform: translateY(-2px);
        border-color: var(--accent);
        box-shadow: var(--shadow-elevation-md);
    }

    .event-title {
        font-size: calc(15px*var(--text-scale));
        font-weight: 800;
        color: var(--text-main);
    }

    .empty-day {
        margin-top: 32px;
        padding: 16px;
        border-radius: 16px;
        border: 1px dashed var(--glass-border);
        text-align: center;
        color: var(--text-dim);
        background: var(--bg-card);
    }
</style>
