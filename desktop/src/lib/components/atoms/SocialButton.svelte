<script lang="ts">
    import type { Snippet } from "svelte";

    let {
        href = "",
        title = "",
        children,
    }: {
        href?: string;
        title?: string;
        children?: Snippet;
    } = $props();
</script>

<a {href} {title} class="flex items-center justify-center w-[40px] h-[40px] rounded-[12px] bg-(--bg-card) border border-(--glass-border) text-(--text-dim) hover:text-(--accent) hover:border-(--accent)/30 transition-all cursor-pointer no-underline">
    {#if children}
        {@render children()}
    {/if}
</a>
