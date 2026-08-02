<script lang="ts">
    import { FileText } from "@lucide/svelte";

    let {
        title,
        content,
        color = "yellow",
        onClick,
    }: {
        title?: string;
        content: string;
        color?: "yellow" | "green" | "blue" | "pink" | "purple";
        onClick?: () => void;
    } = $props();

    const colorMap: Record<string, string> = {
        yellow: "bg-yellow-400/20 border-yellow-400/30",
        green: "bg-green-400/20 border-green-400/30",
        blue: "bg-blue-400/20 border-blue-400/30",
        pink: "bg-pink-400/20 border-pink-400/30",
        purple: "bg-purple-400/20 border-purple-400/30",
    };
</script>

<button
    class="rounded-[12px] border p-4 text-left w-full transition-all hover:-translate-y-[2px] hover:shadow-lg cursor-pointer {colorMap[color] || colorMap.yellow}"
    onclick={onClick}
>
    {#if title}
        <div class="flex items-center gap-2 mb-2">
            <FileText size={14} />
            <span class="text-[12px] font-extrabold text-(--text-main) truncate">{title}</span>
        </div>
    {/if}
    <p class="text-[12px] font-medium text-(--text-dim) leading-relaxed line-clamp-4">{content}</p>
</button>
