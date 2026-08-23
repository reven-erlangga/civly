<script lang="ts">
    import type { Snippet } from "svelte";

    interface Props {
        class?: string;
        variant?: "default" | "ghost";
        header?: Snippet;
        children?: Snippet;
        footer?: Snippet;
        onclick?: (e: MouseEvent) => void;
        animations?: { hover?: boolean };
    }

    let {
        class: className = "",
        variant = "default",
        header,
        children,
        footer,
        onclick,
        animations = { hover: true },
    }: Props = $props();
</script>

{#if onclick}
    <button
        type="button"
        class="bg-[var(--bg-window)] backdrop-blur-(--glass-blur) {variant === 'ghost' ? '' : 'border border-[var(--glass-border)]'} rounded-[var(--radius-floating)] p-5 flex flex-col gap-4 text-left transition-[transform,opacity,box-shadow,background-color,border-color] duration-150 {animations.hover ? 'hover:-translate-y-0.5 hover:shadow-(--shadow-elevation-card-hover) hover:border-[var(--accent)]/30 hover:ring-1 hover:ring-[var(--accent)]/20' : ''} {className}"
        {onclick}
    >
        {#if header}
            <div class="flex justify-between items-start">
                {@render header()}
            </div>
        {/if}

        {#if children}
            <div class="flex-grow flex flex-col min-h-0">
                {@render children()}
            </div>
        {/if}

        {#if footer}
            <div class="border-t border-[var(--glass-border)] pt-3.5 mt-auto">
                {@render footer()}
            </div>
        {/if}
    </button>
{:else}
    <div
        class="bg-[var(--bg-window)] backdrop-blur-(--glass-blur) {variant === 'ghost' ? '' : 'border border-[var(--glass-border)]'} rounded-[var(--radius-floating)] p-5 flex flex-col gap-4 transition-[transform,opacity,box-shadow,background-color,border-color] duration-150 {animations.hover ? 'hover:-translate-y-0.5 hover:shadow-(--shadow-elevation-card-hover) hover:border-[var(--accent)]/30 hover:ring-1 hover:ring-[var(--accent)]/20' : ''} {className}"
    >
        {#if header}
            <div class="flex justify-between items-start">
                {@render header()}
            </div>
        {/if}

        {#if children}
            <div class="flex-grow flex flex-col min-h-0">
                {@render children()}
            </div>
        {/if}

        {#if footer}
            <div class="border-t border-[var(--glass-border)] pt-3.5 mt-auto">
                {@render footer()}
            </div>
        {/if}
    </div>
{/if}
