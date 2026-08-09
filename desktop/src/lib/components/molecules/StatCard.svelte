<script lang="ts">
    import type { Snippet } from "svelte";

    let {
        label = "",
        value = "",
        desc = "",
        color = "var(--text-main)",
        size = "md",
        icon,
        class: className = "",
    }: {
        label?: string;
        value?: string;
        desc?: string;
        color?: string;
        size?: "sm" | "md" | "lg";
        icon?: Snippet;
        class?: string;
    } = $props();
</script>

<div
    class="glass-card p-5 rounded-[var(--radius-floating)] flex flex-col gap-1.5 min-w-0 transition-[transform,box-shadow,border-color] duration-150 hover:-translate-y-0.5 hover:shadow-(--shadow-elevation-lg) {className}"
>
    <div class="flex items-center gap-2">
        {#if icon}
            <span style="color: {color}; display: flex; align-items: center;" class="shrink-0">
                {@render icon()}
            </span>
        {/if}
        <span
            class="text-[calc(11px*var(--text-scale))] font-extrabold text-(--text-dim) uppercase tracking-[0.06em] truncate"
            >{label}</span
        >
    </div>
    <span
        class="font-extrabold tracking-tight {size === 'lg'
            ? 'text-[calc(32px*var(--text-scale))]'
            : size === 'md'
              ? 'text-[calc(24px*var(--text-scale))]'
              : 'text-[calc(18px*var(--text-scale))]'}"
        style="color: {color}"
        >{value}</span
    >
    {#if desc}
        <span class="text-[calc(11px*var(--text-scale))] text-(--text-dim)">{desc}</span>
    {/if}
</div>
