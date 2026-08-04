<script lang="ts">
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import type { ProcurementAsset } from "../types/procurement.type";

    let {
        assets = [],
        onAddAsset = () => {},
        onEditAsset = (_asset: ProcurementAsset) => {},
        onDeleteAsset = (_asset: ProcurementAsset) => {},
    } = $props<{
        assets?: ProcurementAsset[];
        onAddAsset?: () => void;
        onEditAsset?: (asset: ProcurementAsset) => void;
        onDeleteAsset?: (asset: ProcurementAsset) => void;
    }>();
</script>

<div class="glass-card p-5 rounded-[18px] flex flex-col gap-3 h-full">
    <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
            <DynamicIcon name="box" size={18} />
            <h3 class="text-[15px] font-extrabold text-(--text-main) m-0">Aset / Material</h3>
        </div>
        <button
            type="button"
            onclick={onAddAsset}
            class="flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-[12px] font-extrabold border border-(--glass-border) bg-(--bg-card) text-(--accent) hover:bg-(--accent-dim) cursor-pointer transition-colors"
        >
            <DynamicIcon name="plus" size={14} />
            Tambah Aset
        </button>
    </div>

    {#if assets.length === 0}
        <div class="flex flex-col items-center justify-center gap-2 py-8 text-center">
            <DynamicIcon name="box" size={28} />
            <p class="text-[13px] font-bold text-(--text-dim) m-0">Belum ada aset tercatat.</p>
        </div>
    {:else}
        <ul class="flex flex-col gap-2 overflow-auto max-h-[320px]">
            {#each assets as asset (asset.id)}
                <li class="flex items-center gap-3 p-3 rounded-[12px] bg-(--bg-card) border border-(--glass-border)">
                    <div class="w-9 h-9 rounded-[10px] bg-(--accent-dim) flex items-center justify-center shrink-0">
                        <DynamicIcon name="box" size={16} />
                    </div>
                    <div class="flex-1 min-w-0">
                        <p class="text-[13px] font-extrabold text-(--text-main) m-0 truncate">{asset.assetName}</p>
                        <p class="text-[11px] font-bold text-(--text-dim) m-0 truncate">
                            {#if asset.quantity != null}{asset.quantity} {asset.unit || "unit"}{:else}—{/if}
                            {#if asset.specification} · {asset.specification}{/if}
                        </p>
                    </div>
                    <button
                        type="button"
                        title="Edit Aset"
                        onclick={() => onEditAsset(asset)}
                        class="p-2 rounded-lg text-(--text-dim) hover:text-(--accent) hover:bg-(--accent-dim) cursor-pointer transition-colors shrink-0"
                    >
                        <DynamicIcon name="m-edit" size={14} />
                    </button>
                    <button
                        type="button"
                        title="Hapus Aset"
                        onclick={() => onDeleteAsset(asset)}
                        class="p-2 rounded-lg text-(--text-dim) hover:text-red-500 hover:bg-red-500/10 cursor-pointer transition-colors shrink-0"
                    >
                        <DynamicIcon name="trash" size={14} />
                    </button>
                </li>
            {/each}
        </ul>
    {/if}
</div>
