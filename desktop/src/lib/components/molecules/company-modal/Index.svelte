<script lang="ts">
    import { WizardStep } from "$lib/components/molecules/wizard-step";
    import { Alert, Modal, Select } from "$lib/components/atoms";
    import { forms } from "$lib/guidelines";
    import CompanyLogoPicker from "../../../../features/management/company/shared/parts/CompanyLogoPicker.svelte";
    import { createCompanyFormStore } from "../../../../shared/stores/company-form.stores";
    import { createCompanyStore } from "../../../../features/management/company/read/stores/company.stores";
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

    // ponytail: reset form only on closed→open transition, so a save that
    // updates selectedCompany doesn't jump back to step 0 before dismiss.
    let wasOpen = $state(false);

    $effect(() => {
        if (isOpen && !wasOpen) {
            currentStep = 0;
            if ($selectedCompany) {
                formStore.startEdit($selectedCompany);
            } else {
                formStore.startCreate();
            }
        }
        wasOpen = isOpen;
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
    onClose={() => { if (!$isLoading) mainStore.closeModal(); }}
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
                            class="{forms.label} flex items-center gap-1"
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
                            class={forms.textInput}
                        />
                        {#if $errors.name}
                            <span class={forms.fieldError}
                                >{$errors.name}</span
                            >
                        {/if}
                    </div>

                    <!-- Kode Perusahaan -->
                    <div class="flex flex-col gap-1.5">
                        <label
                            for="company-code"
                            class={forms.label}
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
                            class={forms.textInput}
                        />
                        {#if $errors.code}
                            <span class={forms.fieldError}
                                >{$errors.code}</span
                            >
                        {/if}
                    </div>

                    <!-- Bentuk Usaha -->
                    <Select
                        id="company-legal-entity"
                        label="Bentuk Usaha"
                        placeholder="Pilih bentuk usaha"
                        value={$data.legalEntity}
                        disabled={$isLoading}
                        onchange={(val) => formStore.updateField("legalEntity", val)}
                        options={[
                            { value: "", label: "Pilih bentuk usaha" },
                            { value: "PT", label: "PT (Perseroan Terbatas)" },
                            { value: "CV", label: "CV (Commanditaire Vennootschap)" },
                            { value: "Firma", label: "Firma" },
                            { value: "Perorangan", label: "Perorangan" },
                            { value: "Koperasi", label: "Koperasi" },
                            { value: "Yayasan", label: "Yayasan" },
                            { value: "Lainnya", label: "Lainnya" },
                        ]}
                    />

                    <!-- Status -->
                    <Select
                        id="company-status"
                        label="Status"
                        value={$data.status}
                        disabled={$isLoading}
                        onchange={(val) => formStore.updateField("status", val)}
                        options={[
                            { value: "active", label: "Aktif" },
                            { value: "inactive", label: "Non-aktif" },
                        ]}
                    />
                </div>
            </div>
            {:else if currentStep === 1}
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <!-- Email -->
                <div class="flex flex-col gap-1.5">
                    <label
                        for="company-email"
                        class={forms.label}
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
                        class={forms.textInput}
                    />
                    {#if $errors.email}
                        <span class={forms.fieldError}
                            >{$errors.email}</span
                        >
                    {/if}
                </div>

                <!-- Phone -->
                <div class="flex flex-col gap-1.5">
                    <label
                        for="company-phone"
                        class={forms.label}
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
                        class={forms.textInput}
                    />
                    {#if $errors.phone}
                        <span class={forms.fieldError}
                            >{$errors.phone}</span
                        >
                    {/if}
                </div>

                <!-- Fax -->
                <div class="flex flex-col gap-1.5">
                    <label
                        for="company-fax"
                        class={forms.label}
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
                        class={forms.textInput}
                    />
                    {#if $errors.fax}
                        <span class={forms.fieldError}
                            >{$errors.fax}</span
                        >
                    {/if}
                </div>

                <!-- Website -->
                <div class="flex flex-col gap-1.5">
                    <label
                        for="company-website"
                        class={forms.label}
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
                        class={forms.textInput}
                    />
                    {#if $errors.website}
                        <span class={forms.fieldError}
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
                        class={forms.label}
                    >
                        Alamat Lengkap
                    </label>
                    <textarea
                        id="company-address"
                        rows="2"
                        class={forms.textArea}
                        placeholder="Jl. Sudirman No. 1, Jakarta"
                        value={$data.fullAddress}
                        oninput={(e: Event) =>
                            formStore.updateField(
                                "fullAddress",
                                (e.target as HTMLTextAreaElement).value,
                            )}
                        disabled={$isLoading}></textarea>
                    {#if $errors.fullAddress}
                        <span class={forms.fieldError}
                            >{$errors.fullAddress}</span
                        >
                    {/if}
                </div>

                <!-- Province -->
                <div class="flex flex-col gap-1.5">
                    <label for="company-province" class={forms.label}>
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
                        class={forms.textInput}
                    />
                </div>

                <!-- City -->
                <div class="flex flex-col gap-1.5">
                    <label for="company-city" class={forms.label}>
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
                        class={forms.textInput}
                    />
                </div>

                <!-- Postal Code -->
                <div class="flex flex-col gap-1.5">
                    <label for="company-postal-code" class={forms.label}>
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
                        class={forms.textInput}
                    />
                    {#if $errors.postalCode}
                        <span class={forms.fieldError}
                            >{$errors.postalCode}</span
                        >
                    {/if}
                </div>

                <!-- Country -->
                <div class="flex flex-col gap-1.5">
                    <label for="company-country" class={forms.label}>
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
                        class={forms.textInput}
                    />
                </div>

                <!-- Industry -->
                <div class="flex flex-col gap-1.5">
                    <label for="company-industry" class={forms.label}>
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
                        class={forms.textInput}
                    />
                </div>

                <!-- Founded Year -->
                <div class="flex flex-col gap-1.5">
                    <label for="company-founded-year" class={forms.label}>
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
                        class={forms.textInput}
                    />
                    {#if $errors.foundedYear}
                        <span class={forms.fieldError}
                            >{$errors.foundedYear}</span
                        >
                    {/if}
                </div>

                <!-- Employees Count -->
                <div class="flex flex-col gap-1.5">
                    <label for="company-employees" class={forms.label}>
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
                        class={forms.textInput}
                    />
                    {#if $errors.employeesCount}
                        <span class={forms.fieldError}
                            >{$errors.employeesCount}</span
                        >
                    {/if}
                </div>

                <!-- Tax ID (NPWP) -->
                <div class="flex flex-col gap-1.5">
                    <label for="company-taxid" class={forms.label}>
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
                        class={forms.textInput}
                    />
                </div>

                <!-- Description -->
                <div class="flex flex-col gap-1.5 sm:col-span-2">
                    <label for="company-desc" class={forms.label}>
                        Deskripsi
                    </label>
                    <textarea
                        id="company-desc"
                        rows="2"
                        class={forms.textArea}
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
