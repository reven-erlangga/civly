<script lang="ts">
    import { fly, fade } from "svelte/transition";
    import { onMount } from "svelte";
    import { Languages, Check } from "@lucide/svelte";
    import { getCurrentLocale, setLanguage } from "$lib/utils/i18n";

    const options = [
        { code: "id", label: "Bahasa Indonesia" },
        { code: "en", label: "English" },
    ];

    let open = $state(false);
    let ref: HTMLElement;

    function currentLabel() {
        const cur = getCurrentLocale();
        return options.find((o) => o.code === cur)?.label || cur;
    }

    function pick(code: string) {
        setLanguage(code);
        open = false;
    }

    function onDocClick(e: MouseEvent) {
        if (ref && !ref.contains(e.target as Node)) open = false;
    }
    onMount(() => {
        document.addEventListener("click", onDocClick);
        return () => document.removeEventListener("click", onDocClick);
    });
</script>

<div class="lang-selector" bind:this={ref}>
    <button
        type="button"
        class="lang-trigger"
        onclick={() => (open = !open)}
        title={currentLabel()}
        aria-haspopup="menu"
        aria-expanded={open}
    >
        <Languages size={16} />
    </button>

    {#if open}
        <div
            class="lang-menu floating-glass"
            transition:fly={{ y: 6, duration: 150, opacity: 0 }}
            role="menu"
        >
            {#each options as opt}
                <button
                    type="button"
                    class="lang-item"
                    class:active={getCurrentLocale() === opt.code}
                    role="menuitem"
                    onclick={() => pick(opt.code)}
                >
                    <span class="lang-label">{opt.label}</span>
                    {#if getCurrentLocale() === opt.code}
                        <Check size={14} class="lang-check" />
                    {/if}
                </button>
            {/each}
        </div>
    {/if}
</div>

<style>
    .lang-selector {
        position: relative;
        display: inline-flex;
    }
    .lang-trigger {
        width: 38px;
        height: 38px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 12px;
        border: none;
        background: transparent;
        color: var(--text-dim);
        cursor: pointer;
        transition: background 0.15s, color 0.15s;
    }
    .lang-trigger:hover { background: var(--bg-card); color: var(--accent); }
    .lang-menu {
        position: absolute;
        top: calc(100% + 10px);
        right: 0;
        z-index: 1000;
        min-width: 170px;
        padding: 6px;
        border-radius: 12px;
    }
    .lang-item {
        width: 100%;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 10px;
        border: none;
        border-radius: 8px;
        background: transparent;
        color: var(--text-main);
        font-size: calc(12px*var(--text-scale));
        font-weight: 700;
        cursor: pointer;
        text-align: left;
    }
    .lang-item:hover { background: var(--bg-card); }
    .lang-item.active { background: var(--accent-dim); color: var(--accent); }
</style>
