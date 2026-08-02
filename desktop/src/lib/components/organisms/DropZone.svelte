<script lang="ts">
    import { uiState } from "$lib/stores/ui.svelte";
    import { fade, fly, scale } from "svelte/transition";
    import { elasticOut } from "svelte/easing";
    import { Upload } from "@lucide/svelte";
    import { t } from "$lib/utils/i18n";

    let zoneEl = $state<HTMLElement | null>(null);
    let isMagnetic = $derived.by(() => {
        if (!uiState.isDragging || !zoneEl) return false;
        const rect = zoneEl.getBoundingClientRect();
        const buffer = 40; // Expand hit area
        return (
            uiState.dragX >= rect.left - buffer &&
            uiState.dragX <= rect.right + buffer &&
            uiState.dragY >= rect.top - buffer &&
            uiState.dragY <= rect.bottom + buffer
        );
    });

    function handleDrop(e?: DragEvent) {
        if (e) e.preventDefault();
        uiState.endDrag();
    }
</script>

{#if uiState.isDragging || uiState.stagedItems.length > 0}
    <div 
        class="drop-zone-container"
        in:fly={{ y: 100, duration: 600, easing: elasticOut }}
        out:fly={{ y: 100, duration: 300 }}
    >
        <div 
            bind:this={zoneEl}
            class="drop-zone"
            class:magnetic={isMagnetic}
            class:has-items={uiState.stagedItems.length > 0}
            ondrop={handleDrop}
            ondragover={(e) => e.preventDefault()}
            role="presentation"
        >
            {#if uiState.stagedItems.length === 0}
                <div class="empty-prompt" in:fade>
                    <div class="icon-wiggle">
                        <Upload size={28} stroke-width={2.5} />
                    </div>
                    <span>{t('dropZone.dropHint') || 'Drop to stage items'}</span>
                </div>
            {:else}
                <div class="staged-content" in:scale={{ start: 0.9 }}>
                    <div class="count-pill">{uiState.stagedItems.length}</div>
                    <div class="meta">
                        <span class="title">{t('dropZone.title')}</span>
                        <span class="subtitle">{t('dropZone.subtitle')}</span>
                    </div>
                    <div class="actions">
                        <button class="btn-action primary" onclick={() => alert(t('dropZone.moving') || 'Moving items...')}>{t('dropZone.move') || 'Move'}</button>
                        <button class="btn-action" onclick={() => alert(t('dropZone.copying') || 'Copying items...')}>{t('dropZone.copy') || 'Copy'}</button>
                        <button class="btn-action danger" onclick={() => uiState.clearStaging()}>{t('dropZone.clear') || 'Clear'}</button>
                    </div>
                </div>
            {/if}
        </div>
    </div>
{/if}

<style>
    .drop-zone-container {
        position: fixed;
        bottom: 40px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 20000; /* High enough but let dragged items be higher */
        pointer-events: none;
    }

    .drop-zone {
        pointer-events: auto;
        min-width: 320px;
        min-height: 90px;
        padding: 20px 32px;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 30px;
        background: rgba(28, 28, 30, 0.9);
        backdrop-filter: blur(20px);
        -webkit-backdrop-filter: blur(20px);
        border: 1.5px dashed rgba(255,255,255,0.2);
        transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        box-shadow: 0 40px 80px rgba(0,0,0,0.6);
        color: #fff;
    }

    :global([data-theme="light"]) .drop-zone {
        background: rgba(255, 255, 255, 0.95);
        border-color: rgba(0,0,0,0.1);
        box-shadow: 0 40px 80px rgba(0,0,0,0.12), 0 0 0 1px rgba(0,0,0,0.05);
        color: #000;
    }

    .drop-zone.magnetic {
        transform: scale(1.15);
        border-color: var(--accent);
        background: var(--accent-dim);
        border-style: solid;
        box-shadow: 0 0 50px var(--accent-dim);
    }

    :global([data-theme="light"]) .drop-zone.magnetic {
        background: var(--accent-dim);
        border-color: var(--accent);
    }

    .drop-zone.has-items {
        border-style: solid;
        border-color: var(--glass-border);
        background: var(--bg-window);
        min-width: 460px;
    }

    :global([data-theme="light"]) .drop-zone.has-items {
        background: #ffffff;
        border-color: rgba(0,0,0,0.05);
    }

    .empty-prompt {
        display: flex;
        align-items: center;
        gap: 16px;
        color: inherit;
        font-weight: 800;
        font-size: 16px;
    }

    .icon-wiggle {
        animation: wiggle 1.5s ease-in-out infinite;
        color: var(--accent);
    }

    @keyframes wiggle {
        0%, 100% { transform: rotate(-8deg); }
        50% { transform: rotate(8deg); }
    }

    .staged-content {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 20px;
    }

    .count-pill {
        width: 52px;
        height: 52px;
        background: var(--accent);
        color: #fff;
        border-radius: 18px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 22px;
        font-weight: 900;
        box-shadow: 0 8px 24px rgba(0, 122, 255, 0.3);
    }

    .meta { display: flex; flex-direction: column; gap: 2px; flex: 1; }
    .title { font-size: 17px; font-weight: 850; color: inherit; }
    .subtitle { font-size: 12px; color: var(--text-dim); font-weight: 600; }

    .actions { display: flex; gap: 10px; }
    .btn-action {
        padding: 10px 18px;
        border-radius: 12px;
        font-size: 13px;
        font-weight: 750;
        border: none;
        background: rgba(255,255,255,0.05);
        color: inherit;
        cursor: pointer;
        transition: all 0.2s;
    }

    :global([data-theme="light"]) .btn-action {
        background: rgba(0,0,0,0.05);
    }

    .btn-action:hover { transform: translateY(-1px); background: rgba(255,255,255,0.1); }
    :global([data-theme="light"]) .btn-action:hover { background: rgba(0,0,0,0.08); }

    .btn-action.primary { background: var(--accent); color: #fff; }
    .btn-action.danger { color: #ff3b30; }
    .btn-action.danger:hover { background: rgba(255, 59, 48, 0.1); }
</style>
