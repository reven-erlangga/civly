<script lang="ts">
    import { t } from "$lib/utils/i18n";
    import Modal from "$lib/components/atoms/Modal.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import { createCompanyStore } from "../stores/company.stores";

    const store = createCompanyStore();
    const { showDetailModal, selectedCompany, isLoading, showConfirmDelete } = store;

    let confirmText = $state("");

    function handleEdit() {
        if ($selectedCompany) {
            const comp = $selectedCompany;
            store.closeDetailModal();
            store.openModal(comp);
        }
    }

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
    open={$showDetailModal}
    title={t('company.detailTitle')}
    onClose={() => store.closeDetailModal()}
    maxWidth="640px"
    panelPadding="24px"
>
    {#snippet children()}
        {#if $showConfirmDelete}
            <div class="flex flex-col gap-4 p-4 text-left">
                <div class="flex items-center gap-3 text-[#ff3b30]">
                    <DynamicIcon name="m-trash" size={24} />
                    <h3 class="text-lg font-black m-0">{t('company.delete')}</h3>
                </div>
                <p class="text-sm text-[var(--text-dim)] m-0">
                    Tindakan ini akan menghapus <strong>{$selectedCompany?.name}</strong> secara permanen.
                    Ketik nama perusahaan untuk konfirmasi.
                </p>
                <input
                    type="text"
                    placeholder={t('company.deletePlaceholder')}
                    bind:value={confirmText}
                    class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[13px] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[#ff3b30] focus:shadow-[0_0_0_3px_rgba(255,59,48,0.15)]"
                />
                <div class="flex items-center justify-end gap-3 pt-2">
                    <Button variant="ghost" size="md" onclick={cancelDelete}>{t('common.cancel')}</Button>
                    <Button
                        variant="primary"
                        size="md"
                        onclick={handleDelete}
                        disabled={confirmText !== $selectedCompany?.name}
                        class="bg-[#ff3b30] hover:bg-[#d62d20] border-none text-white min-w-[120px]"
                    >
                        Hapus
                    </Button>
                </div>
            </div>
        {:else if $isLoading}
            <div class="flex flex-col items-center justify-center py-12 text-[var(--text-dim)] gap-3">
                <div class="w-8 h-8 rounded-xl bg-[var(--accent-dim)] text-[var(--accent)] flex items-center justify-center animate-spin">
                    <DynamicIcon name="m-spin" size={20} />
                </div>
                <span class="text-xs font-semibold">{t('common.loading')}</span>
            </div>
        {:else if $selectedCompany}
            <div class="flex flex-col gap-5 text-left">
                <!-- Header Card Info -->
                <div class="flex items-center gap-3.5 border-b border-[var(--glass-border)] pb-4">
                    <div class="w-12 h-12 rounded-2xl bg-[var(--accent-dim)] text-[var(--accent)] font-black text-lg flex items-center justify-center shrink-0 uppercase shadow-sm">
                        {$selectedCompany.code ? $selectedCompany.code.slice(0, 2) : $selectedCompany.name.slice(0, 2)}
                    </div>
                    <div class="flex flex-col gap-0.5">
                        <div class="flex items-center gap-2">
                            <h2 class="text-lg font-black tracking-tight text-[var(--text-main)] m-0">
                                {$selectedCompany.name}
                            </h2>
                            {#if $selectedCompany.code}
                                <span class="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--glass-border)] text-[11px] font-mono font-bold text-[var(--text-dim)]">
                                    {$selectedCompany.code}
                                </span>
                            {/if}
                        </div>
                        <p class="text-xs text-[var(--text-dim)] font-mono font-bold m-0 opacity-80">
                            ID: {$selectedCompany.id}
                        </p>
                    </div>
                </div>

                <!-- Detail Grid Info -->
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div class="flex flex-col gap-1 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[10px] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">{t('company.email')}</span>
                        {#if $selectedCompany.email?.censored}
                            <span class="text-xs font-bold text-blue-600 dark:text-blue-400 inline-flex items-center gap-1.5">
                                <DynamicIcon name="m-mail" size={14} />
                                {$selectedCompany.email.censored}
                            </span>
                        {:else}
                            <span class="text-xs text-[var(--text-dim)] opacity-50">-</span>
                        {/if}
                    </div>
                    <div class="flex flex-col gap-1 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[10px] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">{t('company.phone')}</span>
                        {#if $selectedCompany.phone?.censored}
                            <span class="text-xs font-bold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1.5">
                                <DynamicIcon name="m-phone" size={14} />
                                {$selectedCompany.phone.censored}
                            </span>
                        {:else}
                            <span class="text-xs text-[var(--text-dim)] opacity-50">-</span>
                        {/if}
                    </div>
                    <div class="flex flex-col gap-1 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[10px] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">{t('company.fax')}</span>
                        {#if $selectedCompany.fax?.censored}
                            <span class="text-xs font-bold text-[var(--text-main)] inline-flex items-center gap-1.5">
                                {$selectedCompany.fax.censored}
                            </span>
                        {:else}
                            <span class="text-xs text-[var(--text-dim)] opacity-50">-</span>
                        {/if}
                    </div>
                    <div class="flex flex-col gap-1 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[10px] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">{t('company.website')}</span>
                        {#if $selectedCompany.website}
                            <a href={$selectedCompany.website.startsWith("http") ? $selectedCompany.website : `https://${$selectedCompany.website}`}
                                target="_blank" rel="noreferrer"
                                class="text-xs font-bold text-[var(--accent)] hover:underline inline-flex items-center gap-1 truncate">
                                {$selectedCompany.website}
                            </a>
                        {:else}
                            <span class="text-xs text-[var(--text-dim)] opacity-50">-</span>
                        {/if}
                    </div>
                    <div class="flex flex-col gap-1 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[10px] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">Status</span>
                        {#if $selectedCompany.status}
                            <span class="text-xs font-bold inline-flex items-center gap-1.5 {($selectedCompany.status || '').toLowerCase() === 'active' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}">
                                <span class="w-1.5 h-1.5 rounded-full {($selectedCompany.status || '').toLowerCase() === 'active' ? 'bg-emerald-500' : 'bg-red-500'}"></span>
                                {($selectedCompany.status || '').toLowerCase() === 'active' ? 'Aktif' : 'Non-aktif'}
                            </span>
                        {:else}
                            <span class="text-xs text-[var(--text-dim)] opacity-50">-</span>
                        {/if}
                    </div>
                    <div class="flex flex-col gap-1 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[10px] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">Industri</span>
                        <span class="text-xs font-semibold text-[var(--text-main)]">
                            {$selectedCompany.industry || "-"}
                        </span>
                    </div>
                    <div class="flex flex-col gap-1 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[10px] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">Lokasi</span>
                        <span class="text-xs font-semibold text-[var(--text-main)]">
                            {[$selectedCompany.city, $selectedCompany.country].filter(Boolean).join(", ") || "-"}
                        </span>
                    </div>
                    <div class="flex flex-col gap-1 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[10px] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">NPWP</span>
                        <span class="text-xs font-mono font-semibold text-[var(--text-main)]">
                            {$selectedCompany.taxId || "-"}
                        </span>
                    </div>
                </div>

                <!-- Full Address -->
                <div class="flex flex-col gap-1 p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                    <span class="text-[10px] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">{t('company.address')}</span>
                    <p class="text-xs font-semibold text-[var(--text-main)] m-0 leading-relaxed">
                        {$selectedCompany.fullAddress || t('company.addressEmpty')}
                    </p>
                </div>

                <!-- Description -->
                {#if $selectedCompany.description}
                    <div class="flex flex-col gap-1 p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[10px] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">Deskripsi</span>
                        <p class="text-xs font-semibold text-[var(--text-main)] m-0 leading-relaxed whitespace-pre-wrap">
                            {$selectedCompany.description}
                        </p>
                    </div>
                {/if}

                <!-- Timestamps -->
                <div class="flex items-center justify-between text-[11px] text-[var(--text-dim)] px-1 pt-1 border-t border-[var(--glass-border)]">
                    <span> {t('common.created')}: {$selectedCompany.createdAt || "-"}</span>
                    <span> {t('common.updated')}: {$selectedCompany.updatedAt || "-"}</span>
                </div>

                <!-- Action Buttons -->
                <div class="flex items-center justify-between gap-3 pt-2">
                    <Button variant="danger" size="sm" onclick={() => store.openConfirmDelete($selectedCompany)} class="flex items-center gap-1.5">
                        <DynamicIcon name="m-trash" size={14} />
                        Hapus
                    </Button>
                    <div class="flex items-center gap-3">
                        <Button variant="ghost" size="md" onclick={() => store.closeDetailModal()}>
                            Tutup
                        </Button>
                        <Button variant="primary" size="md" onclick={handleEdit} class="flex items-center gap-1.5">
                            <DynamicIcon name="m-edit" size={14} />
                            Edit Profil
                        </Button>
                    </div>
                </div>
            </div>
        {/if}
    {/snippet}
</Modal>
