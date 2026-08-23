<script lang="ts">
    import { t } from "$lib/utils/i18n";
    import { Button, DynamicIcon, Modal } from "$lib/components/atoms";
    import { buttons, forms, layout, text } from "$lib/guidelines";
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
                <h3 class="{text.sectionHeading} m-0">{t('company.delete')}</h3>
            </div>
            <p class="{text.bodyLarge} m-0">
                {t('company.deleteInstruction', { name: $selectedCompany?.name || '' })}
            </p>
            <input
                type="text"
                placeholder={t('company.deletePlaceholder')}
                bind:value={confirmText}
                class="{forms.textInput} focus:border-(--color-danger) focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-danger)_15%,transparent)]"
            />
            <div class={layout.modalFooter}>
                <Button variant="ghost" size="md" onclick={cancelDelete}>{t('common.cancel')}</Button>
                <Button
                    variant="primary"
                    size="md"
                    onclick={handleDelete}
                    disabled={confirmText !== $selectedCompany?.name}
                    class={buttons.variants.dangerSolid}
                >
                    {t('common.delete')}
                </Button>
            </div>
        </div>
    {/snippet}
</Modal>
