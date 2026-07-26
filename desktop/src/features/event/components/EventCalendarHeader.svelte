<script lang="ts">
    import EventDateNavigation from "./EventDateNavigation.svelte";
    import EventViewSelector from "./EventViewSelector.svelte";
    import type { EventView } from "../types/event.type";

    let {
        title = "",
        subtitle = "",
        isCurrentMonthToday = false,
        currentView = $bindable<EventView>("month"),
        onOpenSelector = () => {},
        onPrevious = () => {},
        onToday = () => {},
        onNext = () => {},
        onChangeView = () => {}
    } = $props<{
        title?: string;
        subtitle?: string;
        isCurrentMonthToday?: boolean;
        currentView?: EventView;
        onOpenSelector?: () => void;
        onPrevious?: () => void;
        onToday?: () => void;
        onNext?: () => void;
        onChangeView?: (value: EventView) => void;
    }>();
</script>

<div class="page-header">
    <button class="title-wrap" type="button" onclick={onOpenSelector}>
        <span class="title-row">
            <span class="title-text">{title}</span>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3">
                <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
        </span>
        <span class="subtitle">{subtitle}</span>
    </button>

    <div class="actions">
        <EventDateNavigation
            isToday={isCurrentMonthToday}
            onPrevious={onPrevious}
            onToday={onToday}
            onNext={onNext}
        />

        <EventViewSelector bind:value={currentView} onChange={onChangeView} />
    </div>
</div>

<style>
    .page-header {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 20px;
    }

    .title-wrap {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 6px;
        text-align: left;
        transition: opacity 0.2s ease;
    }

    .title-wrap:hover {
        opacity: 0.72;
    }

    .title-row {
        display: flex;
        align-items: center;
        gap: 8px;
        color: var(--text-main);
    }

    .title-text {
        font-size: 32px;
        font-weight: 900;
        letter-spacing: -0.04em;
        line-height: 1;
    }

    .title-row svg {
        color: var(--text-dim);
    }

    .subtitle {
        color: var(--text-dim);
        font-size: 14px;
    }

    .actions {
        display: flex;
        align-items: center;
        gap: 24px;
    }

    @media (max-width: 920px) {
        .page-header {
            flex-direction: column;
            align-items: stretch;
        }

        .actions {
            flex-wrap: wrap;
            gap: 12px;
        }
    }
</style>
