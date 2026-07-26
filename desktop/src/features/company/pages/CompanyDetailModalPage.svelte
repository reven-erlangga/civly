<script lang="ts">
    import Modal from "$lib/components/atoms/Modal.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import { createCompanyStore } from "../stores/company.store";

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
    title="Profil Detail Perusahaan"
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
                <span class="text-xs font-semibold">Memuat profil perusahaan...</span>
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
                    <!-- Email Contact -->
                    <div class="flex flex-col gap-1 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[10px] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">Email Kontak</span>
                        {#if $selectedCompany.email?.censored}
                            <span class="text-xs font-bold text-blue-600 dark:text-blue-400 inline-flex items-center gap-1.5">
                                <DynamicIcon name="m-mail" size={14} />
                                {$selectedCompany.email.censored}
                            </span>
                        {:else}
                            <span class="text-xs text-[var(--text-dim)] opacity-50">-</span>
                        {/if}
                    </div>

                    <!-- Phone Contact -->
                    <div class="flex flex-col gap-1 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[10px] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">Nomor Telepon</span>
                        {#if $selectedCompany.phone?.censored}
                            <span class="text-xs font-bold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1.5">
                                <DynamicIcon name="m-phone" size={14} />
                                {$selectedCompany.phone.censored}
                            </span>
                        {:else}
                            <span class="text-xs text-[var(--text-dim)] opacity-50">-</span>
                        {/if}
                    </div>

                    <!-- Fax Contact -->
                    <div class="flex flex-col gap-1 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[10px] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">Nomor Fax</span>
                        {#if $selectedCompany.fax?.censored}
                            <span class="text-xs font-bold text-[var(--text-main)] inline-flex items-center gap-1.5">
                                {$selectedCompany.fax.censored}
                            </span>
                        {:else}
                            <span class="text-xs text-[var(--text-dim)] opacity-50">-</span>
                        {/if}
                    </div>

                    <!-- Website -->
                    <div class="flex flex-col gap-1 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                        <span class="text-[10px] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">Website URL</span>
                        {#if $selectedCompany.website}
                            <a
                                href={$selectedCompany.website.startsWith("http") ? $selectedCompany.website : `https://${$selectedCompany.website}`}
                                target="_blank"
                                rel="noreferrer"
                                class="text-xs font-bold text-[var(--accent)] hover:underline inline-flex items-center gap-1 truncate"
                            >
                                {$selectedCompany.website}
                            </a>
                        {:else}
                            <span class="text-xs text-[var(--text-dim)] opacity-50">-</span>
                        {/if}
                    </div>
                </div>

                <!-- Full Address -->
                <div class="flex flex-col gap-1 p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                    <span class="text-[10px] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">Alamat Lengkap</span>
                    <p class="text-xs font-semibold text-[var(--text-main)] m-0 leading-relaxed">
                        {$selectedCompany.fullAddress || "Tidak ada informasi alamat lengkap."}
                    </p>
                </div>

                <!-- Timestamps -->
                <div class="flex items-center justify-between text-[11px] text-[var(--text-dim)] px-1 pt-1 border-t border-[var(--glass-border)]">
                    <span>Dibuat: {$selectedCompany.createdAt || "-"}</span>
                    <span>Diubah: {$selectedCompany.updatedAt || "-"}</span>
                </div>

                <!-- Action Buttons -->
                <div class="flex items-center justify-end gap-3 pt-2">
                    <Button variant="ghost" size="md" onclick={() => store.closeDetailModal()}>
                        Tutup
                    </Button>
                    <Button variant="primary" size="md" onclick={handleEdit} class="flex items-center gap-1.5">
                        <DynamicIcon name="m-edit" size={14} />
                        Edit Profil
                    </Button>
                </div>
            </div>
        {/if}
    {/snippet}
</Modal>
