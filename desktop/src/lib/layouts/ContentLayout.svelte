<script lang="ts">
    import type { Snippet } from "svelte";
    import { ArrowLeft } from "@lucide/svelte";
    import { t } from "$lib/utils/i18n";
    import {
        computeEffectiveLayout,
        computeMaxWidth,
        computeMargins,
    } from "$lib/utils/layout.util";

    let {
        title = "",
        subtitle = "",
        showBack = false,
        backLabel = t('common.back'),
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

    // Force full layout on small viewports (shared with MainLayout)
    let effectiveLayout = $derived(computeEffectiveLayout(windowWidth, fullBleed));

    // Responsive max-width that adapts to viewport
    // Use pixel values (not %) so CSS transitions can interpolate smoothly
    let responsiveMaxWidth = $derived(computeMaxWidth(windowWidth, fullBleed));

    // Compute responsive margin for left/center/right using calc() instead of auto
    // so CSS transitions can animate between values smoothly
    let margins = $derived(computeMargins(windowWidth, fullBleed));
    let marginLeftStyle = $derived(margins.marginLeft);
    let marginRightStyle = $derived(margins.marginRight);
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
            class="inline-flex items-center gap-[10px] px-[14px] py-[10px] rounded-[12px] border border-(--glass-border) bg-transparent text-(--text-main) font-extrabold text-[calc(12px*var(--text-scale))] whitespace-nowrap transition-[var(--transition)] hover:-translate-y-px hover:border-(--accent)/35 hover:bg-(--accent)/[0.08] hover:text-(--accent) mb-4"
            onclick={onBack}
        >
            <ArrowLeft size={16} stroke-width={2.5} />
            {backLabel}
        </button>
    {/if}

    {#if title}
        <div class="flex items-start justify-between gap-4 mb-[18px]">
            <div class="min-w-0">
                <h1 class="text-[calc(22px*var(--text-scale))] font-extrabold text-(--text-main) tracking-tight m-0">{title}</h1>
                {#if subtitle}
                    <p class="text-[calc(13px*var(--text-scale))] text-(--text-dim) mt-1 m-0">{subtitle}</p>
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
