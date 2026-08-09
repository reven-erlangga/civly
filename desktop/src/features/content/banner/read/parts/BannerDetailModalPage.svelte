<script lang="ts">
    import { onDestroy } from "svelte";
    import Modal from "$lib/components/atoms/Modal.svelte";
    import type { Banner } from "../../shared/types/banner.type";

    let {
        open = $bindable(false),
        banner = null,
        onClose = () => {}
    } = $props<{
        open?: boolean;
        banner?: Banner | null;
        onClose?: () => void;
    }>();

    let shouldRenderContent = $state(false);
    let animationFrameId: number | null = null;

    function clearScheduledRender() {
        if (animationFrameId !== null) {
            cancelAnimationFrame(animationFrameId);
            animationFrameId = null;
        }
    }

    $effect(() => {
        clearScheduledRender();

        if (!open || !banner) {
            shouldRenderContent = false;
            return;
        }

        shouldRenderContent = false;
        animationFrameId = requestAnimationFrame(() => {
            shouldRenderContent = true;
            animationFrameId = null;
        });
    });

    onDestroy(() => {
        clearScheduledRender();
    });
</script>

<Modal bind:open={open} title={banner?.title ?? ""} {onClose} maxWidth="520px" panelPadding="24px" overlayBlur="6px">
    {#snippet children()}
        <div class="flex flex-col">
            <div class="banner-html-content flex flex-col gap-[14px] p-[18px] rounded-[14px] bg-[var(--bg-card)] border border-[var(--glass-border)]">
                {#if shouldRenderContent && banner}
                    {@html banner.content}
                {:else}
                    <div class="w-full h-14 rounded-[10px] animate-pulse bg-[var(--bg-card)]" aria-hidden="true"></div>
                    <div class="w-[72%] h-3 rounded-[10px] animate-pulse bg-[var(--bg-card)]" aria-hidden="true"></div>
                    <div class="w-full h-3 rounded-[10px] animate-pulse bg-[var(--bg-card)]" aria-hidden="true"></div>
                {/if}
            </div>
        </div>
    {/snippet}
</Modal>

<style>
    .banner-html-content :global(p) {
        margin: 0;
        font-size: calc(14px*var(--text-scale));
        line-height: 1.7;
        color: var(--text-main);
    }
    .banner-html-content :global(strong) {
        color: var(--accent);
    }
    .banner-html-content :global(ul),
    .banner-html-content :global(ol) {
        margin: 0;
        padding-left: 18px;
        color: var(--text-main);
        line-height: 1.7;
    }
    .banner-html-content :global(a) {
        color: var(--accent);
        text-decoration: none;
    }
</style>
