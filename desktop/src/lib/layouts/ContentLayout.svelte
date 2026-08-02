<script lang="ts">
    import { uiState } from "$lib/stores/ui.svelte";
    import type { Snippet } from "svelte";
import { ArrowLeft } from "@lucide/svelte";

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

    let windowWidth = $state(1280);

    $effect(() => {
        function onResize() {
            windowWidth = window.innerWidth;
        }
        onResize();
        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
    });

    // Force full layout on small viewports
    let effectiveLayout = $derived(
        fullBleed ? 'full' :
        windowWidth < 768 ? 'full' :
        windowWidth < 1024 && uiState.layout !== 'full' ? 'center' :
        uiState.layout
    );

    // Responsive max-width that adapts to viewport
    // Use pixel values (not %) so CSS transitions can interpolate smoothly
    let responsiveMaxWidth = $derived.by(() => {
        if (fullBleed || effectiveLayout === 'full') return '9999px';
        if (windowWidth >= 1400) return '960px';
        if (windowWidth >= 1200) return '860px';
        if (windowWidth >= 1024) return '780px';
        if (windowWidth >= 900) return '700px';
        return '9999px';
    });

    // Compute responsive margin for left/center/right using calc() instead of auto
    // so CSS transitions can animate between values smoothly
    let marginLeftStyle = $derived.by(() => {
        if (fullBleed) return '0';
        const mw = responsiveMaxWidth;
        if (mw === '9999px') return '0';
        if (effectiveLayout === 'center') return `calc(max(0px, (100% - ${mw}) / 2))`;
        if (effectiveLayout === 'right') return `calc(max(0px, 100% - ${mw}))`;
        return '0'; // left
    });

    let marginRightStyle = $derived.by(() => {
        if (fullBleed) return '0';
        const mw = responsiveMaxWidth;
        if (mw === '9999px') return '0';
        if (effectiveLayout === 'center') return `calc(max(0px, (100% - ${mw}) / 2))`;
        if (effectiveLayout === 'left') return `calc(max(0px, 100% - ${mw}))`;
        return '0'; // right
    });
</script>

<div
    class="w-full transition-all duration-[450ms] ease-[cubic-bezier(0.16,1,0.3,1)] {fullBleed ? 'h-full flex flex-col min-h-0' : ''} content-layout layout-mode-{effectiveLayout}"
    style="
        max-width: {responsiveMaxWidth};
        margin-left: {marginLeftStyle};
        margin-right: {marginRightStyle};
    "
>
    {#if showBack}
        <button
            class="inline-flex items-center gap-[10px] px-[14px] py-[10px] rounded-[12px] border border-(--glass-border) bg-transparent text-(--text-main) font-extrabold text-[12px] whitespace-nowrap transition-[var(--transition)] hover:-translate-y-px hover:border-(--accent)/35 hover:bg-(--accent)/[0.08] hover:text-(--accent) mb-4"
            onclick={onBack}
        >
            <ArrowLeft size={16} stroke-width={2.5} />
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
