<script lang="ts">
    import { t } from "$lib/utils/i18n";
    import Modal from "$lib/components/atoms/Modal.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import { createCompanyStore } from "../read/stores/company.stores";

    const store = createCompanyStore();
    const { selectedCompany, showConfirmDelete } = store;

    let confirmText = $state("");

    async function handleDelete() {
        if ($selectedCompany && confirmText === $selectedCompany.name) {
            await store.deleteCompany($selectedCompany.id);
            confirmText = "";
        }
    }

    function cancelDelete() {
        store.closeConfirmDelete();
        confirmText = "";
    }
</script>

<Modal
    open={$showConfirmDelete}
    title={t('company.delete')}
    onClose={cancelDelete}
    maxWidth="420px"
    panelPadding="24px"
>
    {#snippet children()}
        <div class="flex flex-col gap-4 p-4 text-left">
            <div class="flex items-center gap-3 text-(--color-danger)">
                <DynamicIcon name="m-trash" size={24} />
                <h3 class="text-[calc(18px*var(--text-scale))] font-black m-0">{t('company.delete')}</h3>
            </div>
            <p class="text-[calc(14px*var(--text-scale))] text-[var(--text-dim)] m-0">
                {t('company.deleteInstruction', { name: $selectedCompany?.name || '' })}
            </p>
            <input
                type="text"
                placeholder={t('company.deletePlaceholder')}
                bind:value={confirmText}
                class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[calc(13px*var(--text-scale))] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-(--color-danger) focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-danger)_15%,transparent)]"
            />
            <div class="flex items-center justify-end gap-3 pt-2">
                <Button variant="ghost" size="md" onclick={cancelDelete}>{t('common.cancel')}</Button>
                <Button
                    variant="primary"
                    size="md"
                    onclick={handleDelete}
                    disabled={confirmText !== $selectedCompany?.name}
                    class="bg-(--color-danger) hover:bg-(--color-danger-hover) border-none text-white min-w-[120px]"
                >
                    {t('common.delete')}
                </Button>
            </div>
        </div>
    {/snippet}
</Modal>
