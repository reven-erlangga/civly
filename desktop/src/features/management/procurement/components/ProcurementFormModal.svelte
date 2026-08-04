<script lang="ts">
    import Modal from "$lib/components/atoms/Modal.svelte";
    import Alert from "$lib/components/atoms/Alert.svelte";
    import WizardStep from "$lib/components/molecules/WizardStep.svelte";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import { createProcurementFormStore } from "../stores/procurement-form.stores";
    import { createProcurementFetchStore } from "../stores/procurement-fetch.stores";
    import type { Procurement } from "../types/procurement.type";
    import { FormStatus } from "@shared/type/response.type";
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

    let autoDismissTimer: ReturnType<typeof setTimeout> | undefined;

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
    title={editProcurement ? "Edit Proyek" : "Buat Proyek Baru"}
    subtitle="Lengkapi data proyek dan informasi pejabat terkait."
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
                steps={["Overview", "Pengadaan"]}
                current={$step}
                onnext={() => formStore.nextStep()}
                onback={() => formStore.prevStep()}
                onsubmit={handleSubmit}
                isSubmitting={$isLoading}
                canNext={$step === 0
                    ? Boolean($data.name.trim() && $data.budget > 0)
                    : Boolean(
                          $data.officerName.trim() && $data.officerTitle.trim(),
                      )}
            >
                {#if $step === 0}
                    <div class="flex flex-col gap-4">
                        <div class="field-group">
                            <label for="proj-name"
                                >Nama Proyek <span class="req">*</span></label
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
                                class="input"
                            />
                            {#if $errors.name}<span class="field-err"
                                    >{$errors.name}</span
                                >{/if}
                        </div>

                        <div class="field-group">
                            <label for="proj-desc">{t('procurement.detailProject')}</label>
                            <textarea
                                id="proj-desc"
                                rows="3"
                                placeholder="Deskripsi proyek..."
                                value={$data.description}
                                oninput={(e) =>
                                    formStore.updateField(
                                        "description",
                                        (e.target as HTMLTextAreaElement).value,
                                    )}
                                disabled={$isLoading}
                                class="input textarea"></textarea>
                        </div>

                        <div class="field-row">
                            <div class="field-group">
                                <label for="proj-budget"
                                    >Budget / Nilai Kontrak <span class="req"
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
                                    class="input"
                                />
                                {#if $errors.budget}<span class="field-err"
                                        >{$errors.budget}</span
                                    >{/if}
                            </div>

                            <div class="field-group">
                                <label for="proj-deadline">{t('procurement.deadlineLabel')}</label>
                                <input
                                    id="proj-deadline"
                                    type="date"
                                    value={$data.deadline}
                                    oninput={(e) =>
                                        formStore.updateField(
                                            "deadline",
                                            (e.target as HTMLInputElement)
                                                .value,
                                        )}
                                    disabled={$isLoading}
                                    class="input"
                                />
                            </div>

                            <div class="field-group">
                                <label for="proj-priority">{t('project.priority')}</label>
                                <select
                                    id="proj-priority"
                                    value={$data.priority}
                                    onchange={(e) =>
                                        formStore.updateField(
                                            "priority",
                                            (e.target as HTMLSelectElement)
                                                .value,
                                        )}
                                    disabled={$isLoading}
                                    class="input"
                                >
                                    <option value="Low">Low</option>
                                    <option value="Medium">Medium</option>
                                    <option value="High">High</option>
                                </select>
                            </div>
                        </div>

                        <div class="field-row">
                            <div class="field-group">
                                <label for="proj-startdate">Tanggal Mulai</label>
                                <input
                                    id="proj-startdate"
                                    type="date"
                                    value={$data.startDate}
                                    oninput={(e) =>
                                        formStore.updateField(
                                            "startDate",
                                            (e.target as HTMLInputElement)
                                                .value,
                                        )}
                                    disabled={$isLoading}
                                    class="input"
                                />
                            </div>

                            <div class="field-group">
                                <label for="proj-category">Kategori</label>
                                <input
                                    id="proj-category"
                                    type="text"
                                    placeholder="Contoh: Infrastruktur IT"
                                    value={$data.category}
                                    oninput={(e) =>
                                        formStore.updateField(
                                            "category",
                                            (e.target as HTMLInputElement)
                                                .value,
                                        )}
                                    disabled={$isLoading}
                                    class="input"
                                />
                            </div>

                            <div class="field-group">
                                <label for="proj-currency">Mata Uang</label>
                                <select
                                    id="proj-currency"
                                    value={$data.currency}
                                    onchange={(e) =>
                                        formStore.updateField(
                                            "currency",
                                            (e.target as HTMLSelectElement)
                                                .value,
                                        )}
                                    disabled={$isLoading}
                                    class="input"
                                >
                                    <option value="IDR">IDR</option>
                                    <option value="USD">USD</option>
                                    <option value="EUR">EUR</option>
                                    <option value="SGD">SGD</option>
                                    <option value="MYR">MYR</option>
                                </select>
                            </div>
                        </div>

                        <div class="field-row">
                            <div class="field-group">
                                <label for="proj-location">Lokasi</label>
                                <input
                                    id="proj-location"
                                    type="text"
                                    placeholder="Contoh: Jakarta Pusat"
                                    value={$data.location}
                                    oninput={(e) =>
                                        formStore.updateField(
                                            "location",
                                            (e.target as HTMLInputElement)
                                                .value,
                                        )}
                                    disabled={$isLoading}
                                    class="input"
                                />
                            </div>

                            <div class="field-group">
                                <label for="proj-progress">Progress (%)</label>
                                <input
                                    id="proj-progress"
                                    type="number"
                                    min="0"
                                    max="100"
                                    value={$data.progress}
                                    oninput={(e) =>
                                        formStore.updateField(
                                            "progress",
                                            parseInt(
                                                (e.target as HTMLInputElement)
                                                    .value,
                                                10,
                                            ) || 0,
                                        )}
                                    disabled={$isLoading}
                                    class="input"
                                />
                            </div>
                        </div>
                    </div>
                {:else if $step === 1}
                    <div class="flex flex-col gap-4">
                        <div class="field-group">
                            <label for="off-name"
                                >Nama Pejabat <span class="req">*</span></label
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
                                class="input"
                            />
                            {#if $errors.officerName}<span class="field-err"
                                    >{$errors.officerName}</span
                                >{/if}
                        </div>

                        <div class="field-group">
                            <label for="off-title"
                                >Jabatan <span class="req">*</span></label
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
                                class="input"
                            />
                            {#if $errors.officerTitle}<span class="field-err"
                                    >{$errors.officerTitle}</span
                                >{/if}
                        </div>

                        <div class="field-row">
                            <div class="field-group">
                                <label for="off-phone">{t('company.phone')}</label>
                                <input
                                    id="off-phone"
                                    type="text"
                                    placeholder="+62812345678"
                                    value={$data.officerPhone}
                                    oninput={(e) =>
                                        formStore.updateField(
                                            "officerPhone",
                                            (e.target as HTMLInputElement)
                                                .value,
                                        )}
                                    disabled={$isLoading}
                                    class="input"
                                />
                            </div>

                            <div class="field-group">
                                <label for="off-email">{t('company.email')}</label>
                                <input
                                    id="off-email"
                                    type="text"
                                    placeholder="budi@company.id"
                                    value={$data.officerEmail}
                                    oninput={(e) =>
                                        formStore.updateField(
                                            "officerEmail",
                                            (e.target as HTMLInputElement)
                                                .value,
                                        )}
                                    disabled={$isLoading}
                                    class="input"
                                />
                            </div>
                        </div>
                    </div>
                {/if}
            </WizardStep>
        </div>
    {/snippet}
</Modal>

<style>
    .field-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
    }

    .field-group {
        display: flex;
        flex-direction: column;
        gap: 6px;
    }

    label {
        font-size: 12px;
        font-weight: 700;
        color: var(--text-main);
    }

    .req {
        color: #ef4444;
    }

    .input {
        width: 100%;
        height: 38px;
        padding: 0 12px;
        border-radius: 10px;
        border: 1.5px solid var(--glass-border);
        background: var(--bg-card);
        color: var(--text-main);
        font-size: 13px;
        font-weight: 600;
        outline: none;
        transition: all 0.15s;
        box-sizing: border-box;
    }

    .input:focus {
        border-color: var(--accent);
        box-shadow: 0 0 0 3px var(--accent-dim);
    }

    .input.textarea {
        height: auto;
        padding: 10px 12px;
        resize: none;
        font-family: inherit;
    }

    select.input {
        appearance: auto;
    }

    .field-err {
        font-size: 11px;
        font-weight: 500;
        color: #ef4444;
    }
</style>
