<script lang="ts">
    import { uiState } from "$lib/stores/ui.svelte";
    import type { Snippet } from "svelte";

    let {
        title = "",
        subtitle = "",
        showBack = false,
        backLabel = "Kembali",
        onBack = () => {},
        fullBleed = false,
        children,
        actions,
    }: {
        title?: string;
        subtitle?: string;
        showBack?: boolean;
        backLabel?: string;
        onBack?: () => void;
        fullBleed?: boolean;
        children: Snippet;
        actions?: Snippet;
    } = $props();
</script>

<div
    class="w-full transition-all duration-[450ms] ease-[cubic-bezier(0.16,1,0.3,1)] {fullBleed ? 'h-full flex flex-col min-h-0' : ''}"
    style="
        max-width: {fullBleed || uiState.layout === 'full' ? '100%' : '960px'};
        margin-left: {fullBleed ? '0' : uiState.layout === 'right' ? 'calc(100% - 960px)' : uiState.layout === 'center' ? 'calc((100% - 960px) * 0.5)' : '0'};
        margin-right: {fullBleed ? '0' : uiState.layout === 'left' ? 'calc(100% - 960px)' : uiState.layout === 'center' ? 'calc((100% - 960px) * 0.5)' : '0'};
    "
>
    {#if showBack}
        <button
            class="inline-flex items-center gap-[10px] px-[14px] py-[10px] rounded-[12px] border border-(--glass-border) bg-transparent text-(--text-main) font-extrabold text-[12px] whitespace-nowrap transition-[var(--transition)] hover:-translate-y-px hover:border-(--accent)/35 hover:bg-(--accent)/[0.08] hover:text-(--accent) mb-4"
            onclick={onBack}
        >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
            {backLabel}
        </button>
    {/if}

    {#if title}
        <div class="flex items-start justify-between gap-4 mb-[18px]">
            <div class="min-w-0">
                <h1 class="text-[22px] font-extrabold text-(--text-main) tracking-tight m-0">{title}</h1>
                {#if subtitle}
                    <p class="text-[13px] text-(--text-dim) mt-1 m-0">{subtitle}</p>
                {/if}
            </div>
            {#if actions}
                <div class="shrink-0 flex items-center gap-2">
                    {@render actions()}
                </div>
            {/if}
        </div>
    {/if}

    {@render children()}
</div>
