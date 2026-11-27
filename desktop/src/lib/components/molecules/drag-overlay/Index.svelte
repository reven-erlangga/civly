<script lang="ts">
    import { uiState } from "$lib/stores/ui/ui.svelte";
    import { scale } from "svelte/transition";
</script>

{#if uiState.isDragging && uiState.dragItem}
    <div 
        class="drag-overlay"
        class:is-returning={uiState.isReturning}
        style="left: {uiState.dragX}px; top: {uiState.dragY}px;"
        transition:scale={{ duration: 150, start: 0.95 }}
    >
        <div class="file-ghost">
            <div class="icon">{uiState.dragItem.icon || 'm-file-text'}</div>
            <div class="info">
                <span class="name">{uiState.dragItem.name}</span>
                <span class="type">{uiState.dragItem.type} Berkas</span>
            </div>
        </div>
    </div>
{/if}

<style>
    .drag-overlay {
        position: fixed;
        width: 180px;
        pointer-events: none;
        z-index: 9999999;
        transform: translate(-50%, -50%) rotate(1.5deg);
        filter: drop-shadow(0 30px 60px rgba(0,0,0,0.3));
        /* ONLY APPLY TRANSITION WHEN RETURNING */
        transition: none;
    }

    .drag-overlay.is-returning {
        transition: all 0.6s cubic-bezier(0.2, 0.8, 0.2, 1);
        transform: translate(-50%, -50%) rotate(0deg) scale(0.9);
        opacity: 0.5;
    }

    .file-ghost {
        background: var(--bg-window);
        border: 2px solid var(--accent);
        border-radius: 18px;
        padding: 20px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
        text-align: center;
        box-shadow: 0 0 0 1px rgba(255,255,255,0.1);
    }

    :global([data-theme="light"]) .file-ghost {
        background: #ffffff;
        box-shadow: 0 10px 30px rgba(0,0,0,0.1), 0 0 0 1px rgba(0,0,0,0.05);
    }

    .icon { font-size: calc(44px*var(--text-scale)); }
    .name { font-size: calc(14px*var(--text-scale)); font-weight: 800; color: var(--text-main); }
    .type { font-size: calc(10px*var(--text-scale)); font-weight: 850; text-transform: uppercase; color: var(--text-dim); }
</style>
