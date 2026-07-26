<script lang="ts">
    import type { Snippet } from "svelte";

    let {
        title = "AI Assistant",
        showBack = false,
        backLabel = "Kembali",
        onBack = () => {},
        children,
        header,
        composer,
    }: {
        title?: string;
        showBack?: boolean;
        backLabel?: string;
        onBack?: () => void;
        children: Snippet;
        header?: Snippet;
        composer: Snippet;
    } = $props();
</script>

<div class="flex flex-col h-full w-full min-h-0 bg-(--bg-main)">
    <!-- Header -->
    <div class="flex items-center gap-3 px-5 py-3 border-b border-(--glass-border) shrink-0 bg-(--bg-main) z-10">
        {#if showBack}
            <button
                class="inline-flex items-center gap-[8px] px-[12px] py-[8px] rounded-[10px] border border-(--glass-border) bg-transparent text-(--text-dim) font-extrabold text-[12px] whitespace-nowrap transition-[var(--transition)] hover:-translate-y-px hover:border-(--accent)/35 hover:bg-(--accent)/[0.08] hover:text-(--accent) shrink-0"
                onclick={onBack}
            >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
                {backLabel}
            </button>
        {/if}
        <h1 class="text-[16px] font-black text-(--text-main) m-0 truncate">{title}</h1>
        {#if header}
            <div class="ml-auto flex items-center gap-2">
                {@render header()}
            </div>
        {/if}
    </div>

    <!-- Chat Content -->
    <div class="flex-1 flex flex-col min-h-0 overflow-hidden">
        {@render children()}
    </div>

    <!-- Composer -->
    <div class="shrink-0 px-5 py-4 border-t border-(--glass-border) bg-(--bg-main)">
        {@render composer()}
    </div>
</div>
