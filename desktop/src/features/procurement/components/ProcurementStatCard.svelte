<script lang="ts">
    import StatCard from "$lib/components/molecules/StatCard.svelte";
    import { LayoutGrid, Check, XCircle } from "@lucide/svelte";

    let {
        label = "",
        value = "",
        color = "var(--text-main)",
        variant = "total",
    }: {
        label?: string;
        value?: string;
        color?: string;
        variant?: "total" | "track" | "overdue";
    } = $props();
</script>

<StatCard {label} {value} {color}>
    {#snippet icon()}
        {#if variant === "track"}
            <Check size="16" />
        {:else if variant === "overdue"}
            <XCircle size="16" />
        {:else}
            <LayoutGrid size="16" />
        {/if}
    {/snippet}
</StatCard>
