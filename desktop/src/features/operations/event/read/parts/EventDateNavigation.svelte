<script lang="ts">
    import SelectorIconButton from "$lib/components/atoms/SelectorIconButton.svelte";
import { ChevronLeft, ChevronRight } from "@lucide/svelte";

    let {
        isToday = false,
        onPrevious = () => {},
        onToday = () => {},
        onNext = () => {}
    } = $props<{
        isToday?: boolean;
        onPrevious?: () => void;
        onToday?: () => void;
        onNext?: () => void;
    }>();
</script>

<div class="navigation-shell">
    <SelectorIconButton ariaLabel="Previous month" onClick={onPrevious}>
        {#snippet children()}
            <ChevronLeft size={16} stroke-width={3} />
        {/snippet}
    </SelectorIconButton>

    <button class="today-pill" class:is-active={isToday} type="button" onclick={onToday}>
        Today
    </button>

    <SelectorIconButton ariaLabel="Next month" onClick={onNext}>
        {#snippet children()}
            <ChevronRight size={16} stroke-width={3} />
        {/snippet}
    </SelectorIconButton>
</div>

<style>
    .navigation-shell {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        padding: 4px;
        border-radius: 14px;
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
    }

    .today-pill {
        height: 32px;
        padding: 0 16px;
        border-radius: 10px;
        font-size: calc(12px*var(--text-scale));
        font-weight: 700;
        color: var(--text-dim);
        transition: all 0.2s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .today-pill:hover {
        color: var(--text-main);
        background: rgba(0, 0, 0, 0.04);
    }

    .today-pill.is-active {
        background: var(--bg-window);
        color: var(--accent);
        border: 1px solid var(--glass-border);
        box-shadow: var(--shadow-elevation-sm);
    }
</style>
