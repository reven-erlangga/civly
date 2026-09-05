<script lang="ts">
    import { SegmentedSelectorStore } from "./segmented-selector.store.svelte";

    type SelectorOption = {
        label: string;
        value: string;
    };

    let {
        value = $bindable(""),
        options = [],
        onChange = () => {}
    } = $props<{
        value?: string;
        options?: SelectorOption[];
        onChange?: (value: string) => void;
    }>();

    const store = new SegmentedSelectorStore();
</script>

<div class="segmented-selector" role="tablist" aria-label="Selector">
    {#each options as option (option.value)}
        <button
            class="selector-item"
            class:is-active={value === option.value}
            type="button"
            role="tab"
            aria-selected={value === option.value}
            onclick={() => store.select(option.value, (v) => value = v, onChange)}
        >
            {option.label}
        </button>
    {/each}
</div>

<style>
    .segmented-selector {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        padding: 4px;
        border-radius: 14px;
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
    }

    .selector-item {
        height: 32px;
        padding: 0 16px;
        border-radius: 10px;
        font-size: calc(12px*var(--text-scale));
        font-weight: 700;
        color: var(--text-dim);
        background: transparent;
        transition: all 0.2s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .selector-item:hover {
        color: var(--text-main);
        background: rgba(0, 0, 0, 0.04);
    }

    .selector-item.is-active {
        background: var(--bg-window);
        color: var(--accent);
        border: 1px solid var(--glass-border);
        box-shadow: var(--shadow-elevation-sm);
    }
</style>
