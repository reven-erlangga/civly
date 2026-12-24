<script lang="ts">
    import { t } from "$lib/utils/i18n";
    import { Button, Input, Modal, Textarea } from "$lib/components/atoms";
    import { layout } from "$lib/guidelines";
    import type { ProcurementAsset } from "../types/procurement.type";

    interface Props {
        show?: boolean;
        asset?: ProcurementAsset | null;
        onClose?: () => void;
        onSave?: (data: {
            assetName: string;
            specification?: string | null;
            quantity?: number | null;
            unit?: string | null;
        }) => void;
    }

    let {
        show = $bindable(false),
        asset = null,
        onClose = () => {},
        onSave,
    }: Props = $props();

    let assetName = $state("");
    let specification = $state("");
    let quantity = $state("");
    let unit = $state("");
    let saving = $state(false);
    let errors = $state<Record<string, string>>({});
    let prevShow = $state(false);

    $effect(() => {
        if (show && !prevShow) {
            errors = {};
            if (asset) {
                assetName = asset.assetName ?? "";
                specification = asset.specification ?? "";
                quantity = asset.quantity != null ? String(asset.quantity) : "";
                unit = asset.unit ?? "";
            } else {
                assetName = "";
                specification = "";
                quantity = "";
                unit = "";
            }
        }
        prevShow = show;
    });

    function handleSave() {
        const nameStr = (assetName ?? "").toString().trim();
        if (!nameStr) {
            errors = { assetName: t('procurement.assetNameRequired') };
            return;
        }
        const qtyRaw = (quantity ?? "").toString().trim();
        const qty = qtyRaw === "" ? null : Number(qtyRaw);
        if (qtyRaw !== "" && (isNaN(qty as number) || (qty as number) < 0)) {
            errors = { quantity: "Jumlah harus angka non-negatif." };
            return;
        }
        const specStr = (specification ?? "").toString().trim();
        const unitStr = (unit ?? "").toString().trim();

        errors = {};
        if (onSave) {
            onSave({
                assetName: nameStr,
                specification: specStr || null,
                quantity: qty,
                unit: unitStr || null,
            });
        }
        show = false;
    }
</script>

<Modal
    bind:open={show}
    title={asset ? t('procurement.editAsset') : t('procurement.addAsset')}
    subtitle={t('procurement.assetModalSubtitle')}
    {onClose}
    maxWidth="480px"
    panelPadding="20px"
>
    {#snippet children()}
        <div class="flex flex-col gap-4">
            <div class="flex flex-col gap-1.5">
                <Input
                    label="Nama Aset *"
                    placeholder="Contoh: Server R760 2U"
                    bind:value={assetName}
                    disabled={saving}
                    error={errors.assetName}
                />
            </div>
            <div class="flex flex-col gap-1.5">
                <Textarea
                    label="Spesifikasi"
                    rows={2}
                    placeholder="Opsional..."
                    bind:value={specification}
                    disabled={saving}
                />
            </div>
            <div class="grid grid-cols-2 gap-3">
                <div class="flex flex-col gap-1.5">
                    <Input
                        label="Jumlah"
                        type="number"
                        placeholder="Opsional"
                        bind:value={quantity}
                        disabled={saving}
                        error={errors.quantity}
                    />
                </div>
                <div class="flex flex-col gap-1.5">
                    <Input
                        label="Satuan"
                        placeholder="Contoh: unit, pcs, set"
                        bind:value={unit}
                        disabled={saving}
                    />
                </div>
            </div>
            <div class={layout.modalFooterBordered}>
                <Button variant="ghost" size="md" onclick={onClose} disabled={saving}>{t('common.cancel')}</Button>
                <Button variant="primary" size="md" onclick={handleSave} disabled={!(assetName ?? "").toString().trim() || saving}>
                    {asset ? t('common.save') : "Tambah"}
                </Button>
            </div>
        </div>
    {/snippet}
</Modal>
