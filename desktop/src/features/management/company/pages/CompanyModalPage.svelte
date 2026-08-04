<script lang="ts">
    import Modal from "$lib/components/atoms/Modal.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import Alert from "$lib/components/atoms/Alert.svelte";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import { createCompanyFormStore } from "../stores/company-form.stores";
    import { createCompanyStore } from "../stores/company.stores";
    import { FormStatus } from "@shared/type/response.type";

    const mainStore = createCompanyStore();
    const { showModal, selectedCompany } = mainStore;

    const formStore = createCompanyFormStore(mainStore);
    const { data, errors, isLoading, status, message } = formStore;

    let autoDismissTimer: ReturnType<typeof setTimeout> | undefined;

    $effect(() => {
        if ($message) {
            clearTimeout(autoDismissTimer);
            autoDismissTimer = setTimeout(() => formStore.dismissAlert(), 5000);
        }
        return () => clearTimeout(autoDismissTimer);
    });

    $effect(() => {
        if ($showModal) {
            if ($selectedCompany) {
                formStore.startEdit($selectedCompany);
            } else {
                formStore.startCreate();
            }
        }
    });

    async function handleSubmit(e: SubmitEvent) {
        e.preventDefault();
        const success = await formStore.submitForm();
        if (success) {
            setTimeout(() => {
                mainStore.closeModal();
            }, 500);
        }
    }
</script>

<Modal
    open={$showModal}
    title={$selectedCompany
        ? "Edit Profil Perusahaan"
        : "Tambah Perusahaan Baru"}
    onClose={() => mainStore.closeModal()}
    maxWidth="680px"
    panelPadding="24px"
>
    {#snippet children()}
        <form onsubmit={handleSubmit} class="flex flex-col gap-4 text-left">
            {#if $message}
                <Alert
                    type={$status === FormStatus.error
                        ? "error"
                        : $status === FormStatus.success
                          ? "success"
                          : "info"}
                    message={$message}
                    visible={true}
                    onclose={() => formStore.dismissAlert()}
                />
            {/if}

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <!-- Nama Perusahaan -->
                <div class="flex flex-col gap-1.5 sm:col-span-2">
                    <label
                        for="company-name"
                        class="text-xs font-bold text-[var(--text-main)] flex items-center gap-1"
                    >
                        Nama Perusahaan <span class="text-red-500">*</span>
                    </label>
                    <input
                        id="company-name"
                        type="text"
                        placeholder="Contoh: PT Nusantara Digital"
                        value={$data.name}
                        oninput={(e: Event) =>
                            formStore.updateField(
                                "name",
                                (e.target as HTMLInputElement).value,
                            )}
                        disabled={$isLoading}
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[13px] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                    />
                    {#if $errors.name}
                        <span class="text-[11px] font-medium text-red-500"
                            >{$errors.name}</span
                        >
                    {/if}
                </div>

                <!-- Kode Perusahaan -->
                <div class="flex flex-col gap-1.5">
                    <label
                        for="company-code"
                        class="text-xs font-bold text-[var(--text-main)]"
                    >
                        Kode Perusahaan
                    </label>
                    <input
                        id="company-code"
                        type="text"
                        placeholder="Contoh: NSD"
                        value={$data.code}
                        oninput={(e: Event) =>
                            formStore.updateField(
                                "code",
                                (e.target as HTMLInputElement).value,
                            )}
                        disabled={$isLoading}
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[13px] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                    />
                    {#if $errors.code}
                        <span class="text-[11px] font-medium text-red-500"
                            >{$errors.code}</span
                        >
                    {/if}
                </div>

                <!-- Website -->
                <div class="flex flex-col gap-1.5">
                    <label
                        for="company-website"
                        class="text-xs font-bold text-[var(--text-main)]"
                    >
                        Website (URL)
                    </label>
                    <input
                        id="company-website"
                        type="text"
                        placeholder="https://nusantara.co.id"
                        value={$data.website}
                        oninput={(e: Event) =>
                            formStore.updateField(
                                "website",
                                (e.target as HTMLInputElement).value,
                            )}
                        disabled={$isLoading}
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[13px] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                    />
                    {#if $errors.website}
                        <span class="text-[11px] font-medium text-red-500"
                            >{$errors.website}</span
                        >
                    {/if}
                </div>

                <!-- Email -->
                <div class="flex flex-col gap-1.5">
                    <label
                        for="company-email"
                        class="text-xs font-bold text-[var(--text-main)]"
                    >
                        Email Kontak
                    </label>
                    <input
                        id="company-email"
                        type="text"
                        placeholder="info@nusantara.co.id"
                        value={$data.email}
                        oninput={(e: Event) =>
                            formStore.updateField(
                                "email",
                                (e.target as HTMLInputElement).value,
                            )}
                        disabled={$isLoading}
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[13px] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                    />
                    {#if $errors.email}
                        <span class="text-[11px] font-medium text-red-500"
                            >{$errors.email}</span
                        >
                    {/if}
                </div>

                <!-- Phone -->
                <div class="flex flex-col gap-1.5">
                    <label
                        for="company-phone"
                        class="text-xs font-bold text-[var(--text-main)]"
                    >
                        Nomor Telepon
                    </label>
                    <input
                        id="company-phone"
                        type="text"
                        placeholder="+62215550123"
                        value={$data.phone}
                        oninput={(e: Event) =>
                            formStore.updateField(
                                "phone",
                                (e.target as HTMLInputElement).value,
                            )}
                        disabled={$isLoading}
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[13px] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                    />
                    {#if $errors.phone}
                        <span class="text-[11px] font-medium text-red-500"
                            >{$errors.phone}</span
                        >
                    {/if}
                </div>

                <!-- Fax -->
                <div class="flex flex-col gap-1.5 sm:col-span-2">
                    <label
                        for="company-fax"
                        class="text-xs font-bold text-[var(--text-main)]"
                    >
                        Nomor Fax
                    </label>
                    <input
                        id="company-fax"
                        type="text"
                        placeholder="+62215550124"
                        value={$data.fax}
                        oninput={(e: Event) =>
                            formStore.updateField(
                                "fax",
                                (e.target as HTMLInputElement).value,
                            )}
                        disabled={$isLoading}
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[13px] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                    />
                    {#if $errors.fax}
                        <span class="text-[11px] font-medium text-red-500"
                            >{$errors.fax}</span
                        >
                    {/if}
                </div>

                <!-- Full Address -->
                <div class="flex flex-col gap-1.5 sm:col-span-2">
                    <label
                        for="company-address"
                        class="text-xs font-bold text-[var(--text-main)]"
                    >
                        Alamat Lengkap
                    </label>
                    <textarea
                        id="company-address"
                        rows="3"
                        class="w-full rounded-xl border-[1.5px] border-[var(--glass-border)] bg-[var(--bg-card)] p-3 text-xs font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60 resize-none"
                        placeholder="Jl. Sudirman No. 1, Jakarta"
                        value={$data.fullAddress}
                        oninput={(e: Event) =>
                            formStore.updateField(
                                "fullAddress",
                                (e.target as HTMLTextAreaElement).value,
                            )}
                        disabled={$isLoading}></textarea>
                    {#if $errors.fullAddress}
                        <span class="text-[11px] font-medium text-red-500"
                            >{$errors.fullAddress}</span
                        >
                    {/if}
                </div>

                <!-- Industry -->
                <div class="flex flex-col gap-1.5">
                    <label for="company-industry" class="text-xs font-bold text-[var(--text-main)]">
                        Industri
                    </label>
                    <input
                        id="company-industry"
                        type="text"
                        placeholder="Contoh: Konstruksi, Teknologi"
                        value={$data.industry}
                        oninput={(e: Event) =>
                            formStore.updateField(
                                "industry",
                                (e.target as HTMLInputElement).value,
                            )}
                        disabled={$isLoading}
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[13px] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                    />
                </div>

                <!-- City -->
                <div class="flex flex-col gap-1.5">
                    <label for="company-city" class="text-xs font-bold text-[var(--text-main)]">
                        Kota
                    </label>
                    <input
                        id="company-city"
                        type="text"
                        placeholder="Contoh: Jakarta Selatan"
                        value={$data.city}
                        oninput={(e: Event) =>
                            formStore.updateField(
                                "city",
                                (e.target as HTMLInputElement).value,
                            )}
                        disabled={$isLoading}
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[13px] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                    />
                </div>

                <!-- Country -->
                <div class="flex flex-col gap-1.5">
                    <label for="company-country" class="text-xs font-bold text-[var(--text-main)]">
                        Negara
                    </label>
                    <input
                        id="company-country"
                        type="text"
                        placeholder="Contoh: Indonesia"
                        value={$data.country}
                        oninput={(e: Event) =>
                            formStore.updateField(
                                "country",
                                (e.target as HTMLInputElement).value,
                            )}
                        disabled={$isLoading}
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[13px] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                    />
                </div>

                <!-- Status -->
                <div class="flex flex-col gap-1.5">
                    <label for="company-status" class="text-xs font-bold text-[var(--text-main)]">
                        Status
                    </label>
                    <select
                        id="company-status"
                        value={$data.status}
                        onchange={(e: Event) =>
                            formStore.updateField(
                                "status",
                                (e.target as HTMLSelectElement).value,
                            )}
                        disabled={$isLoading}
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[13px] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] disabled:opacity-60"
                    >
                        <option value="active">Aktif</option>
                        <option value="inactive">Non-aktif</option>
                    </select>
                </div>

                <!-- Tax ID (NPWP) -->
                <div class="flex flex-col gap-1.5">
                    <label for="company-taxid" class="text-xs font-bold text-[var(--text-main)]">
                        NPWP / Tax ID
                    </label>
                    <input
                        id="company-taxid"
                        type="text"
                        placeholder="00.000.000.0-000.000"
                        value={$data.taxId}
                        oninput={(e: Event) =>
                            formStore.updateField(
                                "taxId",
                                (e.target as HTMLInputElement).value,
                            )}
                        disabled={$isLoading}
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[13px] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                    />
                </div>

                <!-- Description -->
                <div class="flex flex-col gap-1.5 sm:col-span-2">
                    <label for="company-desc" class="text-xs font-bold text-[var(--text-main)]">
                        Deskripsi
                    </label>
                    <textarea
                        id="company-desc"
                        rows="2"
                        class="w-full rounded-xl border-[1.5px] border-[var(--glass-border)] bg-[var(--bg-card)] p-3 text-xs font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60 resize-none"
                        placeholder="Deskripsi singkat perusahaan..."
                        value={$data.description}
                        oninput={(e: Event) =>
                            formStore.updateField(
                                "description",
                                (e.target as HTMLTextAreaElement).value,
                            )}
                        disabled={$isLoading}></textarea>
                </div>
            </div>

            <div
                class="flex items-center justify-end gap-3 pt-3 border-t border-[var(--glass-border)] mt-2"
            >
                <Button
                    variant="ghost"
                    size="md"
                    onclick={() => mainStore.closeModal()}
                    disabled={$isLoading}
                >
                    Batal
                </Button>
                <Button
                    variant="primary"
                    size="md"
                    type="submit"
                    disabled={$isLoading}
                    class="min-w-[120px]"
                >
                    {#if $isLoading}
                        <span class="flex items-center gap-2">
                            <span
                                class="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin"
                            ></span>
                            Menyimpan...
                        </span>
                    {:else}
                        Simpan Data
                    {/if}
                </Button>
            </div>
        </form>
    {/snippet}
</Modal>
