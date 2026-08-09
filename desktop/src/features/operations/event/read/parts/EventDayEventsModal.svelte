<script lang="ts">
    import Modal from "$lib/components/atoms/Modal.svelte";
    import type { Event, EventDateParts } from "../../shared/types/event.type";
    import { t } from "$lib/utils/i18n";

    let {
        open = false,
        selectedDate = null,
        events = [],
        onClose = () => {},
        onSelect = (_event: Event) => {},
        onCreateNew = () => {}
    } = $props<{
        open?: boolean;
        selectedDate?: EventDateParts | null;
        events?: Event[];
        onClose?: () => void;
        onSelect?: (event: Event) => void;
        onCreateNew?: () => void;
    }>();

    function formatDate(isoString: string): string {
        const d = new Date(isoString);
        return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
    }
</script>

<Modal open={open} title="Events" onClose={onClose} maxWidth="400px" panelPadding="24px" overlayBlur="8px">
    {#snippet children()}
        <div class="list-shell">
            {#if selectedDate}
                <p class="date-label">{selectedDate.day}/{selectedDate.month + 1}/{selectedDate.year}</p>
            {/if}

            <div class="event-list">
                {#if events.length > 0}
                    {#each events as event (event.id)}
                        <button class="event-card" type="button" onclick={() => onSelect(event)}>
                            <span class="event-indicator"></span>

                            <span class="event-copy">
                                <span class="event-time">{formatDate(event.eventDate)}</span>
                                <span class="event-title">{event.title}</span>
                            </span>
                        </button>
                    {/each}
                {:else}
                    <div class="empty-state">{t('events.emptyDate')}</div>
                {/if}
            </div>

            <button class="create-button" type="button" onclick={onCreateNew}>
                New Event
            </button>
        </div>
    {/snippet}
</Modal>

<style>
    .list-shell {
        display: flex;
        flex-direction: column;
        gap: 18px;
    }

    .date-label {
        margin: 0;
        font-size: calc(12px*var(--text-scale));
        font-weight: 700;
        color: var(--text-dim);
    }

    .event-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
        max-height: 380px;
        overflow-y: auto;
    }

    .event-card {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px;
        width: 100%;
        text-align: left;
        border-radius: 14px;
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
        transition: all 0.2s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .event-card:hover {
        border-color: var(--accent);
        background: var(--accent-dim);
    }

    .event-indicator {
        width: 4px;
        height: 36px;
        flex-shrink: 0;
        border-radius: 999px;
        background: var(--text-dim);
    }

    .event-copy {
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
    }

    .event-time {
        font-size: calc(10px*var(--text-scale));
        font-weight: 800;
        color: var(--text-dim);
    }

    .event-title {
        font-size: calc(13px*var(--text-scale));
        font-weight: 700;
        color: var(--text-main);
    }

    .empty-state {
        padding: 18px;
        border-radius: 14px;
        background: var(--bg-card);
        border: 1px dashed var(--glass-border);
        color: var(--text-dim);
        text-align: center;
        font-size: calc(13px*var(--text-scale));
    }

    .create-button {
        height: 40px;
        border-radius: 12px;
        border: 1px dashed var(--glass-border);
        background: var(--bg-card);
        color: var(--text-dim);
        font-size: calc(13px*var(--text-scale));
        font-weight: 700;
        transition: all 0.2s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .create-button:hover {
        border-color: var(--accent);
        color: var(--accent);
        background: var(--accent-dim);
    }
</style>
