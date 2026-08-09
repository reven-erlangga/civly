<script lang="ts">
    import type { Snippet } from "svelte";
    import {
        computeEffectiveLayout,
        computeMaxWidth,
        computeMargins,
    } from "$lib/utils/layout.util";

    interface Props {
        children?: Snippet;
        /** Fixed max width of the content column (overrides the responsive value). */
        maxWidth?: string;
        /** Disable the responsive max-width and stretch full width. */
        fullWidth?: boolean;
        /** Whether to pad the page (default true). */
        pad?: boolean;
    }

    let {
        children,
        maxWidth = "",
        fullWidth = false,
        pad = true,
    }: Props = $props();

    let windowWidth = $state(1280);

    $effect(() => {
        function onResize() {
            windowWidth = window.innerWidth;
        }
        onResize();
        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
    });

    // Follows the same rules as ContentLayout so every page honors the
    // page-layout preference (left / center / right / full) from Preferences.
    const layout = $derived(computeEffectiveLayout(windowWidth, fullWidth));
    const responsiveMax = $derived.by(() => {
        if (maxWidth) return maxWidth;
        if (fullWidth || layout === "full") return "9999px";
        return computeMaxWidth(windowWidth);
    });
    const margins = $derived(
        fullWidth ? { marginLeft: "0", marginRight: "0" } : computeMargins(windowWidth),
    );
</script>

<div
    class="flex flex-col h-full w-full overflow-auto animate-up {pad ? 'p-6' : ''}"
>
    <div
        class="w-full mx-auto transition-all duration-[450ms] ease-[cubic-bezier(0.16,1,0.3,1)] layout-mode-{layout}"
        style="max-width: {responsiveMax}; margin-left: {margins.marginLeft}; margin-right: {margins.marginRight};"
    >
        {@render children?.()}
    </div>
</div>
