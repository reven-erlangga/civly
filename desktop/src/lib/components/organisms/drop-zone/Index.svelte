<script lang="ts">
    import { uiState } from "$lib/stores/ui/ui.svelte";
    import { fade, fly, scale } from "svelte/transition";
    import { elasticOut } from "svelte/easing";
    import { Upload } from "@lucide/svelte";
    import { t } from "$lib/utils/i18n";
    import { buttons } from "$lib/guidelines";
    import { DropZoneStore } from "./drop-zone.store.svelte";

    const store = new DropZoneStore();
    let zoneEl = $state<HTMLElement | null>(null);

    $effect(() => {
        if (zoneEl) store.bindZone(zoneEl);
    });
</script>

{#if uiState.isDragging || uiState.stagedItems.length > 0}
    <div
        class="fixed bottom-10 left-1/2 -translate-x-1/2 z-[20000] pointer-events-none"
        in:fly={{ y: 100, duration: 600, easing: elasticOut }}
        out:fly={{ y: 100, duration: 300 }}
    >
        <div
            bind:this={zoneEl}
            class="pointer-events-auto min-w-[320px] min-h-[90px] px-8 py-5 flex items-center justify-center rounded-[30px] bg-[rgba(28,28,30,0.9)] backdrop-blur-[var(--glass-blur)] border-[1.5px] border-dashed border-white/20 transition-all duration-300 shadow-[var(--shadow-elevation-overlay)] text-white {store.isMagnetic ? 'scale-115 border-[var(--accent)] border-solid bg-(--accent-dim) shadow-[0_0_50px_var(--accent-dim)]' : ''} {uiState.stagedItems.length > 0 ? 'border-solid border-(--glass-border) bg-(--bg-window) min-w-[460px]' : ''}"
            ondrop={(e) => store.handleDrop(e)}
            ondragover={(e) => e.preventDefault()}
            role="presentation"
        >
            {#if uiState.stagedItems.length === 0}
                <div class="flex items-center gap-4 text-[inherit] font-extrabold text-[calc(16px*var(--text-scale))]" in:fade>
                    <div class="text-[var(--accent)]" style="animation: wiggle 1.5s ease-in-out infinite;">
                        <Upload size={28} stroke-width={2.5} />
                    </div>
                    <span>{t('dropZone.dropHint') || 'Drop to stage items'}</span>
                </div>
            {:else}
                <div class="w-full flex items-center gap-5" in:scale={{ start: 0.9 }}>
                    <div class="w-[52px] h-[52px] bg-[var(--accent)] text-white rounded-[18px] flex items-center justify-center text-[calc(22px*var(--text-scale))] font-black shadow-[var(--shadow-accent-lg)]">{uiState.stagedItems.length}</div>
                    <div class="flex flex-col gap-0.5 flex-1">
                        <span class="text-[calc(17px*var(--text-scale))] font-[850] text-[inherit]">{t('dropZone.title')}</span>
                        <span class="text-[calc(12px*var(--text-scale))] text-(--text-dim) font-semibold">{t('dropZone.subtitle')}</span>
                    </div>
                    <div class="flex gap-2.5">
                        <button class={buttons.dropActionPrimary} onclick={() => alert(t('dropZone.moving') || 'Moving items...')}>{t('dropZone.move') || 'Move'}</button>
                        <button class={buttons.dropAction} onclick={() => alert(t('dropZone.copying') || 'Copying items...')}>{t('dropZone.copy') || 'Copy'}</button>
                        <button class={buttons.dropActionDanger} onclick={() => uiState.clearStaging()}>{t('dropZone.clear') || 'Clear'}</button>
                    </div>
                </div>
            {/if}
        </div>
    </div>
{/if}

<style>
    @keyframes wiggle {
        0%, 100% { transform: rotate(-8deg); }
        50% { transform: rotate(8deg); }
    }
</style>
