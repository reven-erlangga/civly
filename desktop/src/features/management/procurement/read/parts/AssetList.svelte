<script lang="ts">
    import { t } from "$lib/utils/i18n";
    import { Card, DynamicIcon } from "$lib/components/atoms";
    import type { ProcurementAsset } from "../../shared/types/procurement.type";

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

<Card class="h-full">
    {#snippet header()}
        <div class="flex items-center gap-2">
            <DynamicIcon name="box" size={18} />
            <h3 class="text-[calc(15px*var(--text-scale))] font-extrabold text-(--text-main) m-0">{t('procurement.assetsTitle')}</h3>
        </div>
        <button
            type="button"
            onclick={onAddAsset}
            class="flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-[calc(12px*var(--text-scale))] font-extrabold border border-(--glass-border) bg-(--bg-card) text-(--accent) hover:bg-(--accent-dim) cursor-pointer transition-colors"
        >
            <DynamicIcon name="plus" size={14} />
            {t('procurement.addAsset')}
        </button>
    {/snippet}

    {#if assets.length === 0}
        <div class="flex flex-col items-center justify-center gap-2 py-8 text-center">
            <DynamicIcon name="box" size={28} />
            <p class="text-[calc(13px*var(--text-scale))] font-bold text-(--text-dim) m-0">{t('procurement.assetsEmpty')}</p>
        </div>
    {:else}
        <ul class="flex flex-col gap-2 overflow-auto max-h-[320px]">
            {#each assets as asset (asset.id)}
                <li class="flex items-center gap-3 p-3 rounded-[12px] bg-(--bg-card) border border-(--glass-border)">
                    <div class="w-9 h-9 rounded-[10px] bg-(--accent-dim) flex items-center justify-center shrink-0">
                        <DynamicIcon name="box" size={16} />
                    </div>
                    <div class="flex-1 min-w-0">
                        <p class="text-[calc(13px*var(--text-scale))] font-extrabold text-(--text-main) m-0 truncate">{asset.assetName}</p>
                        <p class="text-[calc(11px*var(--text-scale))] font-bold text-(--text-dim) m-0 truncate">
                            {#if asset.quantity != null && asset.quantity !== undefined}
                                {asset.quantity} {asset.unit || "unit"}
                                {#if asset.specification} · {asset.specification}{/if}
                            {:else if asset.unit}
                                {asset.unit}
                                {#if asset.specification} · {asset.specification}{/if}
                            {:else if asset.specification}
                                {asset.specification}
                            {:else}
                                —
                            {/if}
                        </p>
                    </div>
                    <button
                        type="button"
                        title={t('procurement.editAssetShort')}
                        onclick={() => onEditAsset(asset)}
                        class="p-2 rounded-lg text-(--text-dim) hover:text-(--accent) hover:bg-(--accent-dim) cursor-pointer transition-colors shrink-0"
                    >
                        <DynamicIcon name="m-edit" size={14} />
                    </button>
                    <button
                        type="button"
                        title={t('procurement.deleteAssetShort')}
                        onclick={() => onDeleteAsset(asset)}
                        class="p-2 rounded-lg text-(--text-dim) hover:text-red-500 hover:bg-red-500/10 cursor-pointer transition-colors shrink-0"
                    >
                        <DynamicIcon name="trash" size={14} />
                    </button>
                </li>
            {/each}
        </ul>
    {/if}
</Card>
