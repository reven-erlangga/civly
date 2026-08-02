<script lang="ts">
    import { Building } from "@lucide/svelte";

    let {
        name,
        code,
        onClick,
    }: {
        name: string;
        code?: string;
        onClick?: () => void;
    } = $props();
</script>

<button
    class="flex items-center gap-3 p-3 rounded-[12px] bg-(--bg-card) border border-(--glass-border) text-left w-full transition-all hover:bg-(--accent-dim) hover:-translate-y-[1px] cursor-pointer"
    onclick={onClick}
>
    <div class="w-[36px] h-[36px] rounded-[10px] bg-(--accent)/10 flex items-center justify-center shrink-0">
        <Building size={18} class="text-(--accent)" />
    </div>
    <div class="flex flex-col min-w-0 flex-1">
        <span class="text-[13px] font-bold text-(--text-main) truncate">{name}</span>
        {#if code}
            <span class="text-[11px] font-semibold text-(--text-dim)">{code}</span>
        {/if}
    </div>
</button>
