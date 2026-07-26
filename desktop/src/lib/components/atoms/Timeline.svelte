<script lang="ts">
    interface TimelineItem {
        id: string;
        date: string;
        title: string;
        description: string;
        user: string;
        type: "info" | "success" | "warning" | "error";
    }

    let {
        items = [] as TimelineItem[],
        emptyText = "Tidak ada aktivitas.",
    }: { items?: TimelineItem[]; emptyText?: string } = $props();

    function indicatorColor(type: string): string {
        const map: Record<string, string> = { success: "#34c759", warning: "#ff9500", error: "#ff3b30" };
        return map[type] || "var(--accent)";
    }
</script>

{#if items.length > 0}
    <div class="flex flex-col relative flex-1">
        {#each items as item, i (item.id)}
            <div class="flex gap-4 relative">
                <div class="w-[24px] shrink-0 flex items-start justify-center pt-[2px] relative">
                    {#if i < items.length - 1}
                        <div class="absolute left-[11px] top-[6px] bottom-0 w-[2px] bg-(--glass-border)"></div>
                    {/if}
                    <div class="w-[10px] h-[10px] rounded-full relative z-10" style="background: {indicatorColor(item.type)}; box-shadow: 0 0 0 3px color-mix(in srgb, {indicatorColor(item.type)} 20%, transparent);"></div>
                </div>
                <div class="flex-1 pb-5">
                    <div class="flex items-center gap-2 flex-wrap">
                        <span class="text-[13px] font-extrabold text-(--text-main)">{item.title}</span>
                        <span class="text-[11px] font-bold text-(--text-dim)">{item.date}</span>
                    </div>
                    <p class="text-[12px] text-(--text-muted) leading-relaxed m-0 mt-1 text-justify">{item.description}</p>
                    <span class="text-[11px] font-bold text-(--text-dim) mt-1 block">- {item.user}</span>
                </div>
            </div>
        {/each}
    </div>
{:else}
    <div class="text-center py-8 text-(--text-dim) font-bold text-[13px]">{emptyText}</div>
{/if}
