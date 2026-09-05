<script lang="ts">
    import { fly, fade } from "svelte/transition";
    import { Languages, Check } from "@lucide/svelte";
    import { getCurrentLocale } from "$lib/utils/i18n";
    import { dropdowns } from "$lib/guidelines";
    import { LanguageSelectorStore } from "./language-selector.store.svelte";

    const options = [
        { code: "id", label: "Bahasa Indonesia" },
        { code: "en", label: "English" },
    ];

    const store = new LanguageSelectorStore();
    let containerEl = $state<HTMLElement | null>(null);

    $effect(() => {
        if (containerEl) store.bindRef(containerEl);
    });

    $effect(() => {
        return store.attachCloseListeners();
    });
</script>

<div class="relative inline-flex" bind:this={containerEl}>
    <button
        type="button"
        class={dropdowns.trigger}
        onclick={() => store.toggle()}
        title={store.currentLabel(options)}
        aria-haspopup="menu"
        aria-expanded={store.open}
    >
        <Languages size={16} />
    </button>

    {#if store.open}
        <div
            class="{dropdowns.menu} floating-glass"
            transition:fly={{ y: 6, duration: 150, opacity: 0 }}
            role="menu"
        >
            {#each options as opt}
                <button
                    type="button"
                    class="{dropdowns.item} {getCurrentLocale() === opt.code ? dropdowns.itemActive : ''}"
                    role="menuitem"
                    onclick={() => store.pick(opt.code)}
                >
                    <span>{opt.label}</span>
                    {#if getCurrentLocale() === opt.code}
                        <Check size={14} />
                    {/if}
                </button>
            {/each}
        </div>
    {/if}
</div>
