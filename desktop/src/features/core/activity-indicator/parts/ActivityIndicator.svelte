<script lang="ts">
    import { uiState } from "$lib/stores/ui/ui.svelte";
    import { activityState } from "../stores/activity-indicator.stores.svelte";
    import { AlertCircle, RotateCw } from "@lucide/svelte";
    import { Skeleton } from "$lib/components/atoms";
    import { t } from "$lib/utils/i18n";

    const count = $derived(activityState.pending);
</script>

<div class="relative">
    <button
        class="w-[38px] h-[38px] flex items-center justify-center text-[var(--text-muted)] rounded-xl transition-all duration-200 bg-transparent border border-transparent outline-none cursor-pointer hover:bg-[var(--bg-card)] hover:text-[var(--accent)]"
        class:bg-[var(--accent-dim)]={uiState.showActivityPanel}
        class:text-[var(--accent)]={uiState.showActivityPanel}
        title={t('activity.pendingItems', { count: String(count) })}
        aria-label="Activity Sync"
        onclick={() => uiState.toggleActivityPanel()}
    >
        {#if activityState.syncing}
            <Skeleton variant="circle" class="h-[18px] w-[18px]" />
        {:else if activityState.hasError}
            <AlertCircle size="18" />
        {:else}
            <RotateCw size="18" />
        {/if}
        {#if count > 0}
            <span
                class="absolute -top-0.5 -right-0.5 w-[16px] h-[16px] rounded-full bg-[var(--accent)] text-white text-[calc(8px*var(--text-scale))] font-extrabold flex items-center justify-center"
                >{count}</span
            >
        {/if}
    </button>
</div>
