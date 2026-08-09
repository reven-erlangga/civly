<script lang="ts">
    import EventDateNavigation from "./EventDateNavigation.svelte";
import { ChevronDown } from "@lucide/svelte";
    import EventViewSelector from "./EventViewSelector.svelte";
    import type { EventView } from "../../shared/types/event.type";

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
            <ChevronDown size={20} stroke-width={3} />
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
        font-size: calc(32px*var(--text-scale));
        font-weight: 900;
        letter-spacing: -0.04em;
        line-height: 1;
    }

    :global(.title-row svg) {
        color: var(--text-dim);
    }

    .subtitle {
        color: var(--text-dim);
        font-size: calc(14px*var(--text-scale));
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
