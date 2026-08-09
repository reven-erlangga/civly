<script lang="ts">
    import { onMount } from "svelte";
    import Modal from "$lib/components/atoms/Modal.svelte";
    import { tipsStore } from "../stores/tips.stores";
    import TicketSkeleton from "./TicketSkeleton.svelte";
    import { t } from "$lib/utils/i18n";

    let { open = $bindable(false), onClose = () => {} } = $props<{
        open?: boolean;
        onClose?: () => void;
    }>();

    const { isLoading, htmlContent } = tipsStore;

    onMount(() => {
        tipsStore.loadTips();
    });
</script>

<Modal bind:open={open} title={t('ticket.tipsTitle')} {onClose} maxWidth="580px" panelPadding="24px">
    {#snippet children()}
        {#if $isLoading}
            <TicketSkeleton type="tips" />
        {:else}
            <div class="max-h-[60vh] overflow-y-auto pr-1 select-text scrollbar-thin tips-content">
                {@html $htmlContent}
            </div>
        {/if}
    {/snippet}
</Modal>

<style>
    .scrollbar-thin::-webkit-scrollbar {
        width: 4px;
    }
    
    .scrollbar-thin::-webkit-scrollbar-track {
        background: transparent;
    }
    
    .scrollbar-thin::-webkit-scrollbar-thumb {
        background: var(--glass-border);
        border-radius: 2px;
    }

    /* Markdown Styling */
    .tips-content :global(h1) {
        font-size: calc(15px*var(--text-scale));
        font-weight: 900;
        margin-top: 14px;
        margin-bottom: 8px;
        color: var(--text-main);
        letter-spacing: -0.01em;
        border-bottom: 1px solid var(--glass-border);
        padding-bottom: 4px;
    }

    .tips-content :global(h2),
    .tips-content :global(h3) {
        font-size: calc(13px*var(--text-scale));
        font-weight: 800;
        margin-top: 12px;
        margin-bottom: 6px;
        color: var(--text-main);
    }

    .tips-content :global(p) {
        font-size: calc(12.5px*var(--text-scale));
        color: var(--text-muted);
        line-height: 1.6;
        margin-bottom: 10px;
    }

    .tips-content :global(ul) {
        list-style-type: disc;
        padding-left: 18px;
        margin-bottom: 12px;
        font-size: calc(12.5px*var(--text-scale));
        color: var(--text-muted);
    }

    .tips-content :global(li) {
        margin-bottom: 6px;
        line-height: 1.5;
    }

    .tips-content :global(strong) {
        font-weight: 700;
        color: var(--text-main);
    }

    .tips-content :global(code) {
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: calc(11px*var(--text-scale));
        background: var(--accent-dim);
        color: var(--accent);
        padding: 2px 6px;
        border-radius: 6px;
        font-weight: 600;
    }

    .tips-content :global(hr) {
        margin: 14px 0;
        border: none;
        border-top: 1px solid var(--glass-border);
    }
</style>
