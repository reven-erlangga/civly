<script lang="ts">
    import { Trash2, RotateCcw } from "@lucide/svelte";

    let {
        name,
        type,
        deletedAt,
        onRestore,
        onDelete,
    }: {
        name: string;
        type: string;
        deletedAt: string;
        onRestore?: () => void;
        onDelete?: () => void;
    } = $props();
</script>

<div class="flex items-center gap-3 p-3 rounded-[12px] bg-(--bg-card) border border-(--glass-border)">
    <div class="w-[32px] h-[32px] rounded-[8px] bg-red-500/10 flex items-center justify-center shrink-0">
        <Trash2 size={16} class="text-red-500" />
    </div>
    <div class="flex flex-col min-w-0 flex-1">
        <span class="text-[13px] font-bold text-(--text-main) truncate">{name}</span>
        <span class="text-[11px] text-(--text-dim)">{type} • Dihapus {deletedAt}</span>
    </div>
    <div class="flex gap-1 shrink-0">
        {#if onRestore}
            <button onclick={onRestore} class="p-2 rounded-[8px] border-none bg-transparent text-(--accent) cursor-pointer hover:bg-(--accent-dim) transition-colors" title="Pulihkan">
                <RotateCcw size={14} />
            </button>
        {/if}
        {#if onDelete}
            <button onclick={onDelete} class="p-2 rounded-[8px] border-none bg-transparent text-red-500 cursor-pointer hover:bg-red-500/10 transition-colors" title="Hapus Permanen">
                <Trash2 size={14} />
            </button>
        {/if}
    </div>
</div>
