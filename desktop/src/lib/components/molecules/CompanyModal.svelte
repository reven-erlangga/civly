<script lang="ts">
    import Modal from "$lib/components/atoms/Modal.svelte";
    import Alert from "$lib/components/atoms/Alert.svelte";
    import WizardStep from "$lib/components/molecules/WizardStep.svelte";
    import CompanyLogoPicker from "../../../features/management/company/shared/parts/CompanyLogoPicker.svelte";
    import { createCompanyFormStore } from "../../../shared/stores/company-form.stores";
    import { createCompanyStore } from "../../../features/management/company/read/stores/company.stores";
    import { FormStatus } from "@shared/type/response.type";

    const mainStore = createCompanyStore();
    const { showModal, selectedCompany } = mainStore;

    const formStore = createCompanyFormStore(mainStore);
    const { data, errors, isLoading, status, message } = formStore;

    let currentStep = $state(0);

    let { mode = "create" }: { mode?: "create" | "edit" } = $props();

    const isEdit = $derived(mode === "edit");
    const isOpen = $derived(
        $showModal && (isEdit ? Boolean($selectedCompany) : !$selectedCompany),
    );

    let autoDismissTimer: ReturnType<typeof setTimeout> | undefined;

    $effect(() => {
        if ($message) {
            clearTimeout(autoDismissTimer);
            autoDismissTimer = setTimeout(() => formStore.dismissAlert(), 5000);
        }
        return () => clearTimeout(autoDismissTimer);
    });

    $effect(() => {
        if (isOpen) {
            currentStep = 0;
            if ($selectedCompany) {
                formStore.startEdit($selectedCompany);
            } else {
                formStore.startCreate();
            }
        }
    });

    const canNext = $derived(
        currentStep === 0 ? $data.name.trim().length >= 2 : true,
    );

    async function handleSubmit() {
        const success = await formStore.submitForm();
        if (success) {
            setTimeout(() => {
                mainStore.closeModal();
            }, 500);
        }
    }
</script>

<Modal
    open={isOpen}
    title={isEdit ? "Edit Profil Perusahaan" : "Tambah Perusahaan Baru"}
    onClose={() => mainStore.closeModal()}
    maxWidth="680px"
    panelPadding="24px"
>
    {#snippet children()}
        <div class="flex flex-col gap-4 text-left">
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

            <WizardStep
                steps={["Informasi Dasar", "Detail Kontak", "Alamat & Profil"]}
                current={currentStep}
                onnext={() => currentStep++}
                onback={() => currentStep--}
                onsubmit={handleSubmit}
                isSubmitting={$isLoading}
                {canNext}
            >
            {#if currentStep === 0}
            <div class="flex flex-col gap-4">
                <!-- Logo -->
                <CompanyLogoPicker
                    value={$data.logo}
                    onChange={(logo: string) => formStore.updateField("logo", logo)}
                    disabled={$isLoading}
                />

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <!-- Nama Perusahaan -->
                    <div class="flex flex-col gap-1.5 sm:col-span-2">
                        <label
                            for="company-name"
                            class="text-[calc(12px*var(--text-scale))] font-bold text-[var(--text-main)] flex items-center gap-1"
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
                            class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[calc(13px*var(--text-scale))] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                        />
                        {#if $errors.name}
                            <span class="text-[calc(11px*var(--text-scale))] font-medium text-red-500"
                                >{$errors.name}</span
                            >
                        {/if}
                    </div>

                    <!-- Kode Perusahaan -->
                    <div class="flex flex-col gap-1.5">
                        <label
                            for="company-code"
                            class="text-[calc(12px*var(--text-scale))] font-bold text-[var(--text-main)]"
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
                            class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[calc(13px*var(--text-scale))] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                        />
                        {#if $errors.code}
                            <span class="text-[calc(11px*var(--text-scale))] font-medium text-red-500"
                                >{$errors.code}</span
                            >
                        {/if}
                    </div>

                    <!-- Bentuk Usaha -->
                    <div class="flex flex-col gap-1.5">
                        <label for="company-legal-entity" class="text-[calc(12px*var(--text-scale))] font-bold text-[var(--text-main)]">
                            Bentuk Usaha
                        </label>
                        <select
                            id="company-legal-entity"
                            value={$data.legalEntity}
                            onchange={(e: Event) =>
                                formStore.updateField(
                                    "legalEntity",
                                    (e.target as HTMLSelectElement).value,
                                )}
                            disabled={$isLoading}
                            class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[calc(13px*var(--text-scale))] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] disabled:opacity-60"
                        >
                            <option value="">Pilih bentuk usaha</option>
                            <option value="PT">PT (Perseroan Terbatas)</option>
                            <option value="CV">CV (Commanditaire Vennootschap)</option>
                            <option value="Firma">Firma</option>
                            <option value="Perorangan">Perorangan</option>
                            <option value="Koperasi">Koperasi</option>
                            <option value="Yayasan">Yayasan</option>
                            <option value="Lainnya">Lainnya</option>
                        </select>
                    </div>

                    <!-- Status -->
                    <div class="flex flex-col gap-1.5">
                        <label for="company-status" class="text-[calc(12px*var(--text-scale))] font-bold text-[var(--text-main)]">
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
                            class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[calc(13px*var(--text-scale))] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] disabled:opacity-60"
                        >
                            <option value="active">Aktif</option>
                            <option value="inactive">Non-aktif</option>
                        </select>
                    </div>
                </div>
            </div>
            {:else if currentStep === 1}
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <!-- Email -->
                <div class="flex flex-col gap-1.5">
                    <label
                        for="company-email"
                        class="text-[calc(12px*var(--text-scale))] font-bold text-[var(--text-main)]"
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
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[calc(13px*var(--text-scale))] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                    />
                    {#if $errors.email}
                        <span class="text-[calc(11px*var(--text-scale))] font-medium text-red-500"
                            >{$errors.email}</span
                        >
                    {/if}
                </div>

                <!-- Phone -->
                <div class="flex flex-col gap-1.5">
                    <label
                        for="company-phone"
                        class="text-[calc(12px*var(--text-scale))] font-bold text-[var(--text-main)]"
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
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[calc(13px*var(--text-scale))] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                    />
                    {#if $errors.phone}
                        <span class="text-[calc(11px*var(--text-scale))] font-medium text-red-500"
                            >{$errors.phone}</span
                        >
                    {/if}
                </div>

                <!-- Fax -->
                <div class="flex flex-col gap-1.5">
                    <label
                        for="company-fax"
                        class="text-[calc(12px*var(--text-scale))] font-bold text-[var(--text-main)]"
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
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[calc(13px*var(--text-scale))] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                    />
                    {#if $errors.fax}
                        <span class="text-[calc(11px*var(--text-scale))] font-medium text-red-500"
                            >{$errors.fax}</span
                        >
                    {/if}
                </div>

                <!-- Website -->
                <div class="flex flex-col gap-1.5">
                    <label
                        for="company-website"
                        class="text-[calc(12px*var(--text-scale))] font-bold text-[var(--text-main)]"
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
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[calc(13px*var(--text-scale))] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                    />
                    {#if $errors.website}
                        <span class="text-[calc(11px*var(--text-scale))] font-medium text-red-500"
                            >{$errors.website}</span
                        >
                    {/if}
                </div>
            </div>
            {:else}
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <!-- Full Address -->
                <div class="flex flex-col gap-1.5 sm:col-span-2">
                    <label
                        for="company-address"
                        class="text-[calc(12px*var(--text-scale))] font-bold text-[var(--text-main)]"
                    >
                        Alamat Lengkap
                    </label>
                    <textarea
                        id="company-address"
                        rows="2"
                        class="w-full rounded-xl border-[1.5px] border-[var(--glass-border)] bg-[var(--bg-card)] p-3 text-[calc(12px*var(--text-scale))] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60 resize-none"
                        placeholder="Jl. Sudirman No. 1, Jakarta"
                        value={$data.fullAddress}
                        oninput={(e: Event) =>
                            formStore.updateField(
                                "fullAddress",
                                (e.target as HTMLTextAreaElement).value,
                            )}
                        disabled={$isLoading}></textarea>
                    {#if $errors.fullAddress}
                        <span class="text-[calc(11px*var(--text-scale))] font-medium text-red-500"
                            >{$errors.fullAddress}</span
                        >
                    {/if}
                </div>

                <!-- Province -->
                <div class="flex flex-col gap-1.5">
                    <label for="company-province" class="text-[calc(12px*var(--text-scale))] font-bold text-[var(--text-main)]">
                        Provinsi
                    </label>
                    <input
                        id="company-province"
                        type="text"
                        placeholder="Contoh: DKI Jakarta"
                        value={$data.province}
                        oninput={(e: Event) =>
                            formStore.updateField(
                                "province",
                                (e.target as HTMLInputElement).value,
                            )}
                        disabled={$isLoading}
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[calc(13px*var(--text-scale))] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                    />
                </div>

                <!-- City -->
                <div class="flex flex-col gap-1.5">
                    <label for="company-city" class="text-[calc(12px*var(--text-scale))] font-bold text-[var(--text-main)]">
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
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[calc(13px*var(--text-scale))] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                    />
                </div>

                <!-- Postal Code -->
                <div class="flex flex-col gap-1.5">
                    <label for="company-postal-code" class="text-[calc(12px*var(--text-scale))] font-bold text-[var(--text-main)]">
                        Kode Pos
                    </label>
                    <input
                        id="company-postal-code"
                        type="text"
                        placeholder="Contoh: 12190"
                        value={$data.postalCode}
                        oninput={(e: Event) =>
                            formStore.updateField(
                                "postalCode",
                                (e.target as HTMLInputElement).value,
                            )}
                        disabled={$isLoading}
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[calc(13px*var(--text-scale))] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                    />
                    {#if $errors.postalCode}
                        <span class="text-[calc(11px*var(--text-scale))] font-medium text-red-500"
                            >{$errors.postalCode}</span
                        >
                    {/if}
                </div>

                <!-- Country -->
                <div class="flex flex-col gap-1.5">
                    <label for="company-country" class="text-[calc(12px*var(--text-scale))] font-bold text-[var(--text-main)]">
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
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[calc(13px*var(--text-scale))] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                    />
                </div>

                <!-- Industry -->
                <div class="flex flex-col gap-1.5">
                    <label for="company-industry" class="text-[calc(12px*var(--text-scale))] font-bold text-[var(--text-main)]">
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
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[calc(13px*var(--text-scale))] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                    />
                </div>

                <!-- Founded Year -->
                <div class="flex flex-col gap-1.5">
                    <label for="company-founded-year" class="text-[calc(12px*var(--text-scale))] font-bold text-[var(--text-main)]">
                        Tahun Berdiri
                    </label>
                    <input
                        id="company-founded-year"
                        type="number"
                        min="1800"
                        max="2100"
                        placeholder="Contoh: 2015"
                        value={$data.foundedYear}
                        oninput={(e: Event) =>
                            formStore.updateField(
                                "foundedYear",
                                (e.target as HTMLInputElement).value,
                            )}
                        disabled={$isLoading}
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[calc(13px*var(--text-scale))] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                    />
                    {#if $errors.foundedYear}
                        <span class="text-[calc(11px*var(--text-scale))] font-medium text-red-500"
                            >{$errors.foundedYear}</span
                        >
                    {/if}
                </div>

                <!-- Employees Count -->
                <div class="flex flex-col gap-1.5">
                    <label for="company-employees" class="text-[calc(12px*var(--text-scale))] font-bold text-[var(--text-main)]">
                        Jumlah Karyawan
                    </label>
                    <input
                        id="company-employees"
                        type="number"
                        min="0"
                        placeholder="Contoh: 250"
                        value={$data.employeesCount}
                        oninput={(e: Event) =>
                            formStore.updateField(
                                "employeesCount",
                                (e.target as HTMLInputElement).value,
                            )}
                        disabled={$isLoading}
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[calc(13px*var(--text-scale))] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                    />
                    {#if $errors.employeesCount}
                        <span class="text-[calc(11px*var(--text-scale))] font-medium text-red-500"
                            >{$errors.employeesCount}</span
                        >
                    {/if}
                </div>

                <!-- Tax ID (NPWP) -->
                <div class="flex flex-col gap-1.5">
                    <label for="company-taxid" class="text-[calc(12px*var(--text-scale))] font-bold text-[var(--text-main)]">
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
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[calc(13px*var(--text-scale))] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                    />
                </div>

                <!-- Description -->
                <div class="flex flex-col gap-1.5 sm:col-span-2">
                    <label for="company-desc" class="text-[calc(12px*var(--text-scale))] font-bold text-[var(--text-main)]">
                        Deskripsi
                    </label>
                    <textarea
                        id="company-desc"
                        rows="2"
                        class="w-full rounded-xl border-[1.5px] border-[var(--glass-border)] bg-[var(--bg-card)] p-3 text-[calc(12px*var(--text-scale))] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60 resize-none"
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
            {/if}
            </WizardStep>
        </div>
    {/snippet}
</Modal>
