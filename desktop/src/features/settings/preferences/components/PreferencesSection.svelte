<script lang="ts">
    import { Settings } from "@lucide/svelte";

    let {
        title,
        description,
        children,
    }: {
        title: string;
        description?: string;
        children?: import("svelte").Snippet;
    } = $props();
</script>

<div class="rounded-[14px] border border-(--glass-border) bg-(--bg-card) p-5 flex flex-col gap-4">
    <div class="flex items-start gap-3">
        <div class="w-[36px] h-[36px] rounded-[10px] bg-(--accent)/10 flex items-center justify-center shrink-0">
            <Settings size={18} class="text-(--accent)" />
        </div>
        <div class="flex flex-col gap-1">
            <h3 class="text-[14px] font-extrabold text-(--text-main) m-0">{title}</h3>
            {#if description}
                <p class="text-[12px] text-(--text-dim) m-0">{description}</p>
            {/if}
        </div>
    </div>
    {#if children}
        <div class="flex flex-col gap-3">
            {@render children()}
        </div>
    {/if}
</div>
