<script lang="ts">
    import type { Snippet } from "svelte";

    let {
        label = "",
        value = "",
        color = "var(--text-main)",
        icon,
    }: {
        label?: string;
        value?: string;
        color?: string;
        icon?: Snippet;
    } = $props();
</script>

<div class="glass-card p-4 rounded-[16px] flex flex-col gap-2 min-w-0">
    <div class="flex items-center gap-2">
        {#if icon}
            <span style="color: {color}; display: flex; align-items: center;">
                {@render icon()}
            </span>
        {/if}
        <span class="text-[11px] font-extrabold text-(--text-dim) uppercase tracking-[0.06em]">{label}</span>
    </div>
    <span class="text-[24px] font-extrabold tracking-tight" style="color: {color}">{value}</span>
</div>
