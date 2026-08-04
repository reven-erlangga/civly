<script lang="ts">
    import Modal from "$lib/components/atoms/Modal.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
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

    $effect(() => {
        if (show) {
            errors = {};
            if (asset) {
                assetName = asset.assetName;
                specification = asset.specification || "";
                quantity = asset.quantity != null ? String(asset.quantity) : "";
                unit = asset.unit || "";
            } else {
                assetName = "";
                specification = "";
                quantity = "";
                unit = "";
            }
        }
    });

    function handleSave() {
        if (!assetName.trim()) {
            errors = { assetName: "Nama aset wajib diisi." };
            return;
        }
        const qty = quantity.trim() === "" ? null : Number(quantity);
        if (quantity.trim() !== "" && (isNaN(qty as number) || (qty as number) < 0)) {
            errors = { quantity: "Jumlah harus angka non-negatif." };
            return;
        }
        errors = {};
        if (onSave) {
            onSave({
                assetName: assetName.trim(),
                specification: specification.trim() || null,
                quantity: qty,
                unit: unit.trim() || null,
            });
        }
    }
</script>

<Modal
    bind:open={show}
    title={asset ? "Edit Aset" : "Tambah Aset"}
    subtitle="Catat item/material aset untuk proyek ini."
    {onClose}
    maxWidth="480px"
    panelPadding="20px"
>
    {#snippet children()}
        <div class="flex flex-col gap-4">
            <div class="flex flex-col gap-1.5">
                <label for="asset-name" class="text-[12px] font-bold text-(--text-main)"
                    >Nama Aset <span class="text-red-500">*</span></label
                >
                <input
                    id="asset-name"
                    type="text"
                    placeholder="Contoh: Server R760 2U"
                    bind:value={assetName}
                    disabled={saving}
                    class="w-full h-[38px] px-3 rounded-[10px] border-[1.5px] border-(--glass-border) bg-(--bg-card) text-(--text-main) text-[13px] font-semibold outline-none transition-all focus:border-(--accent) focus:ring-3 focus:ring-(--accent-dim) box-border"
                />
                {#if errors.assetName}<span class="text-[11px] font-medium text-red-500">{errors.assetName}</span
                    >{/if}
            </div>
            <div class="flex flex-col gap-1.5">
                <label for="asset-spec" class="text-[12px] font-bold text-(--text-main)">Spesifikasi</label>
                <textarea
                    id="asset-spec"
                    rows="2"
                    placeholder="Opsional..."
                    bind:value={specification}
                    disabled={saving}
                    class="w-full px-3 py-2.5 rounded-[10px] border-[1.5px] border-(--glass-border) bg-(--bg-card) text-(--text-main) text-[13px] font-semibold outline-none transition-all focus:border-(--accent) focus:ring-3 focus:ring-(--accent-dim) box-border h-auto resize-none font-inherit"></textarea>
            </div>
            <div class="grid grid-cols-2 gap-3">
                <div class="flex flex-col gap-1.5">
                    <label for="asset-qty" class="text-[12px] font-bold text-(--text-main)">Jumlah</label>
                    <input
                        id="asset-qty"
                        type="number"
                        min="0"
                        placeholder="Opsional"
                        bind:value={quantity}
                        disabled={saving}
                        class="w-full h-[38px] px-3 rounded-[10px] border-[1.5px] border-(--glass-border) bg-(--bg-card) text-(--text-main) text-[13px] font-semibold outline-none transition-all focus:border-(--accent) focus:ring-3 focus:ring-(--accent-dim) box-border"
                    />
                    {#if errors.quantity}<span class="text-[11px] font-medium text-red-500">{errors.quantity}</span
                        >{/if}
                </div>
                <div class="flex flex-col gap-1.5">
                    <label for="asset-unit" class="text-[12px] font-bold text-(--text-main)">Satuan</label>
                    <input
                        id="asset-unit"
                        type="text"
                        placeholder="Contoh: unit, pcs, set"
                        bind:value={unit}
                        disabled={saving}
                        class="w-full h-[38px] px-3 rounded-[10px] border-[1.5px] border-(--glass-border) bg-(--bg-card) text-(--text-main) text-[13px] font-semibold outline-none transition-all focus:border-(--accent) focus:ring-3 focus:ring-(--accent-dim) box-border"
                    />
                </div>
            </div>
            <div
                class="flex items-center justify-end gap-3 pt-3 border-t border-(--glass-border)"
            >
                <Button variant="ghost" size="md" onclick={onClose} disabled={saving}>Batal</Button>
                <Button variant="primary" size="md" onclick={handleSave} disabled={!assetName.trim() || saving}>
                    {asset ? "Simpan" : "Tambah"}
                </Button>
            </div>
        </div>
    {/snippet}
</Modal>
