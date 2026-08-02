<script lang="ts">
    let {
        label,
        value,
        trend,
    }: {
        label: string;
        value: string | number;
        trend?: "up" | "down" | "neutral";
    } = $props();

    const trendColors: Record<string, string> = {
        up: "text-green-500",
        down: "text-red-500",
        neutral: "text-yellow-500",
    };
</script>

<div class="rounded-[12px] border border-(--glass-border) bg-(--bg-card) p-4 flex flex-col gap-2">
    <span class="text-[11px] font-extrabold text-(--text-dim) uppercase tracking-wider">{label}</span>
    <div class="flex items-baseline gap-2">
        <span class="text-[28px] font-extrabold text-(--text-main)">{value}</span>
        {#if trend}
            <span class="text-[12px] font-bold {trendColors[trend]}">{trend === "up" ? "↑" : trend === "down" ? "↓" : "→"}</span>
        {/if}
    </div>
</div>
