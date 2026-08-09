<script lang="ts">
    import type { Snippet } from "svelte";

    interface Props {
        title?: string;
        subtitle?: string;
        level?: 1 | 2 | 3 | 4 | 5 | 6;
        class?: string;
        titleClass?: string;
        subtitleClass?: string;
        children?: Snippet;
        subtitleSnippet?: Snippet;
    }

    let {
        title = "",
        subtitle = "",
        level = 2,
        class: className = "",
        titleClass = "",
        subtitleClass = "",
        children,
        subtitleSnippet,
    }: Props = $props();

    const sizeClasses = {
        1: "text-[calc(30px*var(--text-scale))] font-black tracking-tight",
        2: "text-[calc(24px*var(--text-scale))] font-black tracking-tight",
        3: "text-[calc(20px*var(--text-scale))] font-bold tracking-tight",
        4: "text-[calc(18px*var(--text-scale))] font-bold",
        5: "text-[calc(16px*var(--text-scale))] font-semibold",
        6: "text-[calc(14px*var(--text-scale))] font-semibold",
    };
</script>

<div class="flex flex-col {className}">
    {#if level === 1}
        <h1 class="{sizeClasses[1]} text-[var(--text-main)] {titleClass}">
            {#if children}{@render children()}{:else}{title}{/if}
        </h1>
    {:else if level === 2}
        <h2 class="{sizeClasses[2]} text-[var(--text-main)] {titleClass}">
            {#if children}{@render children()}{:else}{title}{/if}
        </h2>
    {:else if level === 3}
        <h3 class="{sizeClasses[3]} text-[var(--text-main)] {titleClass}">
            {#if children}{@render children()}{:else}{title}{/if}
        </h3>
    {:else if level === 4}
        <h4 class="{sizeClasses[4]} text-[var(--text-main)] {titleClass}">
            {#if children}{@render children()}{:else}{title}{/if}
        </h4>
    {:else if level === 5}
        <h5 class="{sizeClasses[5]} text-[var(--text-main)] {titleClass}">
            {#if children}{@render children()}{:else}{title}{/if}
        </h5>
    {:else if level === 6}
        <h6 class="{sizeClasses[6]} text-[var(--text-main)] {titleClass}">
            {#if children}{@render children()}{:else}{title}{/if}
        </h6>
    {/if}

    {#if subtitleSnippet}
        <div class="text-[calc(13px*var(--text-scale))] text-[var(--text-dim)] mt-1 {subtitleClass}">
            {@render subtitleSnippet()}
        </div>
    {:else if subtitle}
        <p class="text-[calc(13px*var(--text-scale))] text-[var(--text-dim)] mt-1 {subtitleClass}">
            {subtitle}
        </p>
    {/if}
</div>
