<script lang="ts">
    import { createProcurementFormStore } from "../../../../shared/stores/procurement-form.stores";
    import { createProcurementFetchStore } from "../../../../features/management/procurement/read/stores/procurement-fetch.stores";
    import type { Procurement } from "../../../../features/management/procurement/shared/types/procurement.type";
    import type { Company } from "../../../../features/management/company/shared/types/company.type";
    import { fetchCompanies } from "../../../../features/management/company/shared/services/company-repository.service";
    import { companiesState } from "$lib/stores/companies/companies.svelte";
    import { uiState } from "$lib/stores/ui/ui.svelte";
    import { resolveServerUrl } from "@shared/utils/server-url.util";
    import { FormStatus } from "@shared/type/response.type";
    import { Modal, Alert, Select, Input, Textarea, DynamicIcon } from "$lib/components/atoms";
    import { WizardStep } from "$lib/components/molecules/wizard-step";
    import { DatePicker } from "$lib/components/molecules/date-picker";
    import { forms } from "$lib/guidelines";
    import { t } from "$lib/utils/i18n";

    interface Props {
        show?: boolean;
        editProcurement?: Procurement | null;
        onClose?: () => void;
        onSaved?: (procurement: Procurement) => void;
    }

    let {
        show = $bindable(false),
        editProcurement = null,
        onClose = () => {},
        onSaved,
    }: Props = $props();

    const fetchStore = createProcurementFetchStore();
    const formStore = createProcurementFormStore();
    const { data, step, errors, status, message, isLoading } = formStore;

    let companies = $state<Company[]>([]);
    let autoDismissTimer: ReturnType<typeof setTimeout> | undefined;

    $effect(() => {
        if (show) {
            companiesState.load(true).then(() => {
                if (companiesState.companies.length > 0 && companies.length === 0) {
                    companies = companiesState.companies as any;
                }
            });
            const serverUrl = resolveServerUrl();
            fetchCompanies(serverUrl).then((list) => {
                if (list && list.length > 0) {
                    companies = list;
                } else if (companiesState.companies.length > 0) {
                    companies = companiesState.companies as any;
                } else {
                    companies = list || [];
                }
            }).catch(() => {
                companies = (companiesState.companies as any) || [];
            });
        }
    });

    let companyOptions = $derived([
        { value: "", label: "-- Pilih Perusahaan --" },
        ...companies.map((c) => ({
            value: c.id,
            label: c.code ? `${c.name} (${c.code})` : c.name,
        })),
    ]);

    $effect(() => {
        if ($message) {
            clearTimeout(autoDismissTimer);
            autoDismissTimer = setTimeout(() => formStore.dismissAlert(), 5000);
        }
        return () => clearTimeout(autoDismissTimer);
    });

    $effect(() => {
        if (show) {
            if (editProcurement) {
                formStore.startEdit(editProcurement);
            } else {
                formStore.startCreate();
            }
        }
    });

    async function handleSubmit() {
        const result = await formStore.submitForm();
        if (result && result.id && onSaved) {
            onSaved(result);
        }
    }
</script>

<Modal
    bind:open={show}
    title={editProcurement ? "Edit Pengadaan" : "Buat Pengadaan Baru"}
    subtitle={t('procurement.formSubtitleTitle')}
    {onClose}
    maxWidth="640px"
    panelPadding="24px"
>
    {#snippet children()}
        <div class="flex flex-col gap-4">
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
                steps={["Overview", "Plan", "Pengadaan"]}
                current={$step}
                onnext={() => formStore.nextStep()}
                onback={() => formStore.prevStep()}
                onsubmit={handleSubmit}
                isSubmitting={$isLoading}
                canNext={$step === 0
                    ? Boolean($data.name.trim())
                    : $step === 1
                      ? Boolean($data.budget > 0)
                      : Boolean(
                            $data.officerName.trim() && $data.officerTitle.trim(),
                        )}
            >
                {#if $step === 0}
                    <div class="flex flex-col gap-4">
                        <div class={forms.fieldGroup}>
                            <label for="proj-name"
                                >{t('procurement.nameLabel')}<span class={forms.required}>*</span></label
                            >
                            <input
                                id="proj-name"
                                type="text"
                                placeholder="Contoh: Pembangunan Jembatan"
                                value={$data.name}
                                oninput={(e) =>
                                    formStore.updateField(
                                        "name",
                                        (e.target as HTMLInputElement).value,
                                    )}
                                disabled={$isLoading}
                                class={forms.textInput}
                            />
                            {#if $errors.name}<span class={forms.fieldError}
                                    >{$errors.name}</span
                                >{/if}
                        </div>

                        <div class={forms.fieldGroup}>
                            <Select
                                id="proj-company"
                                label={t('procurement.implementingCompany')}
                                value={$data.companyId || $data.clientId || ""}
                                disabled={$isLoading}
                                onchange={(val) => {
                                    formStore.updateField("companyId", val);
                                    formStore.updateField("clientId", val);
                                }}
                                options={companyOptions}
                            />
                        </div>

                        <div class={forms.fieldGroup}>
                        <Textarea label={t('procurement.detailProject')} rows={3} placeholder={t('procurement.descriptionPlaceholder2')} value={$data.description} oninput={(e) => formStore.updateField("description", (e.target as HTMLTextAreaElement).value)} disabled={$isLoading} />
                    </div>
                        <div class={forms.fieldGroup}>
                        <Input label="Nama Pemberi Tugas" placeholder="Contoh: PT. Adhi Karya" value={$data.serviceProvider} oninput={(e) => formStore.updateField("serviceProvider", (e.target as HTMLInputElement).value)} disabled={$isLoading} />
                    </div>
                        <div class={forms.fieldRow}>
                            <Select
                                id="proj-priority"
                                label={t('project.priority')}
                                value={$data.priority}
                                disabled={$isLoading}
                                onchange={(val) => formStore.updateField("priority", val)}
                                options={[
                                    { value: "Low", label: "Low" },
                                    { value: "Medium", label: "Medium" },
                                    { value: "High", label: "High" },
                                ]}
                            />

                            <div class={forms.fieldGroup}>
                                <Input label="Kategori" placeholder="Contoh: Infrastruktur IT" value={$data.category} oninput={(e) => formStore.updateField("category", (e.target as HTMLInputElement).value)} disabled={$isLoading} />
                            </div>
                        </div>

                        <div class={forms.fieldRow}>
                            <Select
                                id="proj-currency"
                                label="Mata Uang"
                                value={$data.currency}
                                disabled={$isLoading}
                                onchange={(val) => formStore.updateField("currency", val)}
                                options={[
                                    { value: "IDR", label: "IDR" },
                                    { value: "USD", label: "USD" },
                                    { value: "EUR", label: "EUR" },
                                    { value: "SGD", label: "SGD" },
                                    { value: "MYR", label: "MYR" },
                                ]}
                            />

                            <div class={forms.fieldGroup}>
                                <Input label="Lokasi" placeholder="Contoh: Jakarta Pusat" value={$data.location} oninput={(e) => formStore.updateField("location", (e.target as HTMLInputElement).value)} disabled={$isLoading} />
                            </div>
                        </div>

                        <div class={forms.fieldGroup}>
                            <Input label="Progress (%)" placeholder="0 - 100" value={String($data.progress ?? "")} oninput={(e) => {
                                const raw = (e.target as HTMLInputElement).value;
                                const n = Number(raw);
                                // Keep the field editable while typing; the store
                                // clamps to 0-100 when the form is submitted.
                                formStore.updateField("progress", raw.trim() === "" || !Number.isFinite(n) ? "" : n);
                            }} disabled={$isLoading} />
                        </div>
                    </div>
                {:else if $step === 1}
                    <div class="flex flex-col gap-4">
                        <div class={forms.fieldRow}>
                            <div class={forms.fieldGroup}>
                                <label for="proj-budget"
                                    >Budget / Nilai Kontrak <span class={forms.required}
                                        >*</span
                                    ></label
                                >
                                <input
                                    id="proj-budget"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    placeholder="0"
                                    value={$data.budget || ""}
                                    oninput={(e) =>
                                        formStore.updateField(
                                            "budget",
                                            parseFloat(
                                                (e.target as HTMLInputElement)
                                                    .value,
                                            ) || 0,
                                        )}
                                    disabled={$isLoading}
                                    class={forms.textInput}
                                />
                                {#if $errors.budget}<span class={forms.fieldError}
                                        >{$errors.budget}</span
                                    >{/if}
                            </div>

                            <div class={forms.fieldGroup}>
                                <label for="proj-deadline">{t('procurement.deadlineLabel')}</label>
                                <DatePicker
                                    value={$data.deadline}
                                    onchange={(val) => formStore.updateField("deadline", val)}
                                    placeholder={t('procurement.deadlinePlaceholder')}
                                    disabled={$isLoading}
                                />
                            </div>
                        </div>

                        <div class={forms.fieldRow}>
                            <div class={forms.fieldGroup}>
                                <label for="proj-startdate">Tanggal Mulai</label>
                                <DatePicker
                                    value={$data.startDate}
                                    onchange={(val) => formStore.updateField("startDate", val)}
                                    placeholder={t('procurement.deadlinePlaceholder')}
                                    disabled={$isLoading}
                                />
                            </div>
                        </div>
                    </div>
                {:else if $step === 2}
                    <div class="flex flex-col gap-4">
                        <div class={forms.fieldGroup}>
                            <label for="off-name"
                                >{t('procurement.officerNameLabel')}<span class={forms.required}>*</span></label
                            >
                            <input
                                id="off-name"
                                type="text"
                                placeholder="Contoh: Ir. Budi Santoso"
                                value={$data.officerName}
                                oninput={(e) =>
                                    formStore.updateField(
                                        "officerName",
                                        (e.target as HTMLInputElement).value,
                                    )}
                                disabled={$isLoading}
                                class={forms.textInput}
                            />
                            {#if $errors.officerName}<span class={forms.fieldError}
                                    >{$errors.officerName}</span
                                >{/if}
                        </div>

                        <div class={forms.fieldGroup}>
                            <label for="off-title"
                                >Jabatan <span class={forms.required}>*</span></label
                            >
                            <input
                                id="off-title"
                                type="text"
                                placeholder="Contoh: Site Manager"
                                value={$data.officerTitle}
                                oninput={(e) =>
                                    formStore.updateField(
                                        "officerTitle",
                                        (e.target as HTMLInputElement).value,
                                    )}
                                disabled={$isLoading}
                                class={forms.textInput}
                            />
                            {#if $errors.officerTitle}<span class={forms.fieldError}
                                    >{$errors.officerTitle}</span
                                >{/if}
                        </div>

                        <div class={forms.fieldRow}>
                            <div class={forms.fieldGroup}>
                        <Input label={t('company.phone')} placeholder="+62812345678" value={$data.officerPhone} oninput={(e) => formStore.updateField("officerPhone", (e.target as HTMLInputElement).value)} disabled={$isLoading} />
                    </div>
                            <div class={forms.fieldGroup}>
                        <Input label={t('company.email')} placeholder="budi@company.id" value={$data.officerEmail} oninput={(e) => formStore.updateField("officerEmail", (e.target as HTMLInputElement).value)} disabled={$isLoading} />
                    </div>                        </div>

                        <div class={forms.fieldGroup}>
                        <Textarea label={t('procurement.notes')} rows={3} placeholder={t('procurement.notesPlaceholder2')} value={$data.notes} oninput={(e) => formStore.updateField("notes", (e.target as HTMLTextAreaElement).value)} disabled={$isLoading} />
                    </div>
                    </div>
                {/if}
            </WizardStep>
        </div>
    {/snippet}
</Modal>
