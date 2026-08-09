<script lang="ts">
    import { t } from "$lib/utils/i18n";
    import Modal from "$lib/components/atoms/Modal.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import { createCompanyStore } from "../stores/company.stores";

    const store = createCompanyStore();
    const { showDetailModal, selectedCompany, isLoading } = store;

    function handleEdit() {
        if ($selectedCompany) {
            const comp = $selectedCompany;
            store.closeDetailModal();
            store.openModal(comp);
        }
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
        {#if $isLoading}
            <div class="flex flex-col items-center justify-center py-12 text-[var(--text-dim)] gap-3">
                <div class="w-8 h-8 rounded-xl bg-[var(--accent-dim)] text-[var(--accent)] flex items-center justify-center animate-spin">
                    <DynamicIcon name="m-spin" size={20} />
                </div>
                <span class="text-[calc(12px*var(--text-scale))] font-semibold">{t('common.loading')}</span>
            </div>
        {:else if $selectedCompany}
            <div class="flex flex-col gap-5 text-left">
                <!-- Header Card Info -->
                <div class="flex items-center gap-3.5 border-b border-[var(--glass-border)] pb-4">
                    {#if $selectedCompany.logo}
                        <img
                            src={$selectedCompany.logo}
                            alt={$selectedCompany.name}
                            class="w-12 h-12 rounded-2xl object-contain bg-[var(--bg-card)] border border-[var(--glass-border)] p-1 shrink-0 shadow-sm"
                        />
                    {:else}
                        <div class="w-12 h-12 rounded-2xl bg-[var(--accent-dim)] text-[var(--accent)] font-black text-[calc(18px*var(--text-scale))] flex items-center justify-center shrink-0 uppercase shadow-sm">
                            {$selectedCompany.code ? $selectedCompany.code.slice(0, 2) : $selectedCompany.name.slice(0, 2)}
                        </div>
                    {/if}
                    <div class="flex flex-col gap-0.5">
                        <div class="flex items-center gap-2">
                            <h2 class="text-[calc(18px*var(--text-scale))] font-black tracking-tight text-[var(--text-main)] m-0">
                                {$selectedCompany.name}
                            </h2>
                            {#if $selectedCompany.code}
                                <span class="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--glass-border)] text-[calc(11px*var(--text-scale))] font-mono font-bold text-[var(--text-dim)]">
                                    {$selectedCompany.code}
                                </span>
                            {/if}
                        </div>
                        <p class="text-[calc(12px*var(--text-scale))] text-[var(--text-dim)] font-mono font-bold m-0 opacity-80">
                            ID: {$selectedCompany.id}
                        </p>
                    </div>
                </div>

                <!-- Detail Grid Info -->
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div class="flex flex-col gap-1 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[calc(10px*var(--text-scale))] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">{t('company.email')}</span>
                        {#if $selectedCompany.email?.censored}
                            <span class="text-[calc(12px*var(--text-scale))] font-bold text-blue-600 dark:text-blue-400 inline-flex items-center gap-1.5">
                                <DynamicIcon name="m-mail" size={14} />
                                {$selectedCompany.email.censored}
                            </span>
                        {:else}
                            <span class="text-[calc(12px*var(--text-scale))] text-[var(--text-dim)] opacity-50">-</span>
                        {/if}
                    </div>
                    <div class="flex flex-col gap-1 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[calc(10px*var(--text-scale))] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">{t('company.phone')}</span>
                        {#if $selectedCompany.phone?.censored}
                            <span class="text-[calc(12px*var(--text-scale))] font-bold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1.5">
                                <DynamicIcon name="m-phone" size={14} />
                                {$selectedCompany.phone.censored}
                            </span>
                        {:else}
                            <span class="text-[calc(12px*var(--text-scale))] text-[var(--text-dim)] opacity-50">-</span>
                        {/if}
                    </div>
                    <div class="flex flex-col gap-1 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[calc(10px*var(--text-scale))] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">{t('company.fax')}</span>
                        {#if $selectedCompany.fax?.censored}
                            <span class="text-[calc(12px*var(--text-scale))] font-bold text-[var(--text-main)] inline-flex items-center gap-1.5">
                                {$selectedCompany.fax.censored}
                            </span>
                        {:else}
                            <span class="text-[calc(12px*var(--text-scale))] text-[var(--text-dim)] opacity-50">-</span>
                        {/if}
                    </div>
                    <div class="flex flex-col gap-1 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[calc(10px*var(--text-scale))] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">{t('company.website')}</span>
                        {#if $selectedCompany.website}
                            <a href={$selectedCompany.website.startsWith("http") ? $selectedCompany.website : `https://${$selectedCompany.website}`}
                                target="_blank" rel="noreferrer"
                                class="text-[calc(12px*var(--text-scale))] font-bold text-[var(--accent)] hover:underline inline-flex items-center gap-1 truncate">
                                {$selectedCompany.website}
                            </a>
                        {:else}
                            <span class="text-[calc(12px*var(--text-scale))] text-[var(--text-dim)] opacity-50">-</span>
                        {/if}
                    </div>
                    <div class="flex flex-col gap-1 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[calc(10px*var(--text-scale))] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">Status</span>
                        {#if $selectedCompany.status}
                            <span class="text-[calc(12px*var(--text-scale))] font-bold inline-flex items-center gap-1.5 {($selectedCompany.status || '').toLowerCase() === 'active' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}">
                                <span class="w-1.5 h-1.5 rounded-full {($selectedCompany.status || '').toLowerCase() === 'active' ? 'bg-emerald-500' : 'bg-red-500'}"></span>
                                {($selectedCompany.status || '').toLowerCase() === 'active' ? 'Aktif' : 'Non-aktif'}
                            </span>
                        {:else}
                            <span class="text-[calc(12px*var(--text-scale))] text-[var(--text-dim)] opacity-50">-</span>
                        {/if}
                    </div>
                    <div class="flex flex-col gap-1 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[calc(10px*var(--text-scale))] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">Industri</span>
                        <span class="text-[calc(12px*var(--text-scale))] font-semibold text-[var(--text-main)]">
                            {$selectedCompany.industry || "-"}
                        </span>
                    </div>
                    <div class="flex flex-col gap-1 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[calc(10px*var(--text-scale))] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">Bentuk Usaha</span>
                        <span class="text-[calc(12px*var(--text-scale))] font-semibold text-[var(--text-main)]">
                            {$selectedCompany.legalEntity || "-"}
                        </span>
                    </div>
                    <div class="flex flex-col gap-1 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[calc(10px*var(--text-scale))] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">Lokasi</span>
                        <span class="text-[calc(12px*var(--text-scale))] font-semibold text-[var(--text-main)]">
                            {[$selectedCompany.city, $selectedCompany.province, $selectedCompany.country].filter(Boolean).join(", ") || "-"}
                        </span>
                    </div>
                    <div class="flex flex-col gap-1 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[calc(10px*var(--text-scale))] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">Kode Pos</span>
                        <span class="text-[calc(12px*var(--text-scale))] font-mono font-semibold text-[var(--text-main)]">
                            {$selectedCompany.postalCode || "-"}
                        </span>
                    </div>
                    <div class="flex flex-col gap-1 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[calc(10px*var(--text-scale))] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">Tahun Berdiri</span>
                        <span class="text-[calc(12px*var(--text-scale))] font-semibold text-[var(--text-main)]">
                            {$selectedCompany.foundedYear || "-"}
                        </span>
                    </div>
                    <div class="flex flex-col gap-1 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[calc(10px*var(--text-scale))] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">Jumlah Karyawan</span>
                        <span class="text-[calc(12px*var(--text-scale))] font-semibold text-[var(--text-main)]">
                            {$selectedCompany.employeesCount != null ? `${$selectedCompany.employeesCount.toLocaleString("id-ID")} orang` : "-"}
                        </span>
                    </div>
                    <div class="flex flex-col gap-1 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[calc(10px*var(--text-scale))] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">NPWP</span>
                        <span class="text-[calc(12px*var(--text-scale))] font-mono font-semibold text-[var(--text-main)]">
                            {$selectedCompany.taxId || "-"}
                        </span>
                    </div>
                </div>

                <!-- Full Address -->
                <div class="flex flex-col gap-1 p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                    <span class="text-[calc(10px*var(--text-scale))] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">{t('company.address')}</span>
                    <p class="text-[calc(12px*var(--text-scale))] font-semibold text-[var(--text-main)] m-0 leading-relaxed">
                        {$selectedCompany.fullAddress || t('company.addressEmpty')}
                    </p>
                </div>

                <!-- Description -->
                {#if $selectedCompany.description}
                    <div class="flex flex-col gap-1 p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[calc(10px*var(--text-scale))] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">Deskripsi</span>
                        <p class="text-[calc(12px*var(--text-scale))] font-semibold text-[var(--text-main)] m-0 leading-relaxed whitespace-pre-wrap">
                            {$selectedCompany.description}
                        </p>
                    </div>
                {/if}

                <!-- Timestamps -->
                <div class="flex items-center justify-between text-[calc(11px*var(--text-scale))] text-[var(--text-dim)] px-1 pt-1 border-t border-[var(--glass-border)]">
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
