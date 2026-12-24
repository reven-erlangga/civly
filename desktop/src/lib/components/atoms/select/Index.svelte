<script lang="ts">
    import { t } from "$lib/utils/i18n";
    import { Check, ChevronDown } from "@lucide/svelte";
    import { fly } from "svelte/transition";
    import { portal } from "$lib/utils/portal";
    import { SelectStore } from "./select.store.svelte";
    import type { SelectOption } from "./select.type";

    export type { SelectOption };

    let {
        value = $bindable(),
        options = [],
        id = "",
        label = "",
        placeholder = "Pilih salah satu",
        disabled = false,
        onchange = () => {},
        class: className = "",
    } = $props<{
        value?: any;
        options?: SelectOption[];
        id?: string;
        label?: string;
        placeholder?: string;
        disabled?: boolean;
        onchange?: (val: any) => void;
        class?: string;
    }>();

    const store = new SelectStore();

    const selectedOption = $derived(
        options.find((opt: SelectOption) => String(opt.value) === String(value))
    );

    const displayLabel = $derived(
        selectedOption ? selectedOption.label : (value !== undefined && value !== "" && value !== null ? String(value) : placeholder)
    );

    const isPlaceholder = $derived(
        !selectedOption && (value === undefined || value === "" || value === null)
    );

    $effect(() => {
        if (!store.open) return;
        return store.attachCloseListeners();
    });
    let triggerEl = $state<HTMLButtonElement | null>(null);
    let popupEl = $state<HTMLDivElement | null>(null);

    $effect(() => {
        if (triggerEl) store.bindTrigger(triggerEl);
    });

    $effect(() => {
        if (popupEl) store.bindPopup(popupEl);
    });
</script>

<div class="flex flex-col gap-1.5 w-full relative select-none">
    {#if label}
        <label
            for={id}
            class="text-[calc(11px*var(--text-scale))] font-extrabold text-[var(--text-dim)] uppercase tracking-wider"
        >
            {label}
        </label>
    {/if}

    <!-- Trigger Button -->
    <button
        type="button"
        bind:this={triggerEl}
        {id}
        {disabled}
        onclick={() => store.toggle(disabled)}
        onkeydown={(e) => store.handleKeyDown(e, disabled)}
        aria-haspopup="listbox"
        aria-expanded={store.open}
        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl flex items-center justify-between px-3.5 gap-2 transition-all duration-200 cursor-pointer hover:bg-black/5 hover:border-[rgba(138,180,248,0.4)] focus:outline-none focus:bg-[var(--bg-window)] focus:border-[var(--accent)] focus:shadow-[0_0_0_4px_var(--accent-dim)] disabled:opacity-60 disabled:cursor-not-allowed text-left {className}"
        class:border-[var(--accent)]={store.open}
        class:shadow-[0_0_0_3px_var(--accent-dim)]={store.open}
    >
        <span
            class="text-[calc(13px*var(--text-scale))] font-semibold truncate flex-1 {isPlaceholder ? 'text-[var(--text-dim)] opacity-70' : 'text-[var(--text-main)]'}"
        >
            {displayLabel}
        </span>

        <span
            class="flex items-center text-[var(--text-dim)] transition-transform duration-200"
            class:rotate-180={store.open}
        >
            <ChevronDown size="14" class="opacity-70" strokeWidth="2.5" />
        </span>
    </button>

    <!-- Animated Smooth Floating Dropdown Menu via Portal to Document Body -->
    {#if store.open}
        <div
            bind:this={popupEl}
            use:portal
            transition:fly={{ y: 4, duration: 150, opacity: 0 }}
            style="position: fixed; top: {store.popupPos.top}px; left: {store.popupPos.left}px; width: {store.popupPos.width}px; z-index: 1100000;"
            class="floating-glass min-w-[160px] max-h-[260px] overflow-y-auto p-1.5 rounded-xl bg-[var(--bg-window)] backdrop-blur-2xl border border-[var(--glass-border)] shadow-[0_16px_36px_rgba(0,0,0,0.35)] flex flex-col gap-1"
            role="listbox"
        >
            {#if options.length === 0}
                <div class="px-3 py-2 text-[calc(12px*var(--text-scale))] text-[var(--text-dim)] text-center font-medium">{t('common.noOptions')}</div>
            {:else}
                {#each options as opt}
                    {@const isSelected = String(opt.value) === String(value)}
                    <button
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        disabled={opt.disabled}
                        onclick={() => store.select(opt, disabled, (v) => value = v, onchange)}
                        class="w-full flex items-center justify-between px-3 py-2 rounded-lg text-[calc(12.5px*var(--text-scale))] font-semibold transition-all duration-150 text-left cursor-pointer border-none {isSelected ? 'bg-[var(--accent)] text-white shadow-sm' : 'bg-transparent text-[var(--text-main)] hover:bg-[var(--accent-dim)] hover:text-[var(--accent)]'} disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                        <span class="truncate">{opt.label}</span>
                        {#if isSelected}
                            <Check size="14" strokeWidth="3" class="shrink-0 ml-2" />
                        {/if}
                    </button>
                {/each}
            {/if}
        </div>
    {/if}
</div>
