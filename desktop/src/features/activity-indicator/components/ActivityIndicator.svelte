<script lang="ts">
    import { uiState } from "$lib/stores/ui.svelte";
    import { activityState } from "../stores/activity-indicator.store.svelte";

    const count = $derived(activityState.pending);
</script>

<div class="relative">
    <button
        class="w-[38px] h-[38px] flex items-center justify-center text-[var(--text-muted)] rounded-xl transition-all duration-200 bg-transparent border border-transparent outline-none cursor-pointer hover:bg-[var(--bg-card)] hover:text-[var(--accent)]"
        class:bg-[var(--accent-dim)]={uiState.showActivityPanel}
        class:text-[var(--accent)]={uiState.showActivityPanel}
        title="{count} item pending"
        aria-label="Activity Sync"
        onclick={() => uiState.toggleActivityPanel()}
    >
        {#if activityState.syncing}
            <svg
                class="animate-spin"
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                stroke-width="2.5"
            >
                <circle cx="12" cy="12" r="10" stroke-opacity="0.25" />
                <path d="M12 2a10 10 0 0 1 10 10" stroke-linecap="round" />
            </svg>
        {:else if activityState.hasError}
            <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                stroke-width="2.5"
            >
                <circle cx="12" cy="12" r="10" />
                <line x1="15" y1="9" x2="9" y2="15" />
                <line x1="9" y1="9" x2="15" y2="15" />
            </svg>
        {:else}
            <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                stroke-width="2.5"
            >
                <polyline points="17 1 21 5 17 9" />
                <path d="M3 11V9a4 4 0 0 1 4-4h14" />
                <polyline points="7 23 3 19 7 15" />
                <path d="M21 13v2a4 4 0 0 1-4 4H3" />
            </svg>
        {/if}
        {#if count > 0}
            <span
                class="absolute -top-0.5 -right-0.5 w-[16px] h-[16px] rounded-full bg-[var(--accent)] text-white text-[8px] font-extrabold flex items-center justify-center"
                >{count}</span
            >
        {/if}
    </button>
</div>
