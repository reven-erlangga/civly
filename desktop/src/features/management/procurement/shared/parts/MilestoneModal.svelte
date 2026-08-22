<script lang="ts">
    import Modal from "$lib/components/atoms/Modal.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import DatePicker from "$lib/components/molecules/DatePicker.svelte";
    import DateTimePicker from "$lib/components/molecules/DateTimePicker.svelte";
    import Input from "$lib/components/atoms/Input.svelte";
    import Textarea from "$lib/components/atoms/Textarea.svelte";
    import type { ProcurementMilestone } from "../types/procurement.type";
    import { milestoneFormSchema } from "../schemas/milestone.schema";
    import { t } from "$lib/utils/i18n";

    interface Props {
        show?: boolean;
        milestone?: ProcurementMilestone | null;
        onClose?: () => void;
        onSave?: (data: {
            name: string;
            description?: string | null;
            targetDate?: string | null;
            targetTime?: string | null;
        }) => void;
    }

    let {
        show = $bindable(false),
        milestone = null,
        onClose = () => {},
        onSave,
    }: Props = $props();

    let name = $state("");
    let description = $state("");
    let targetDate = $state("");
    let targetTime = $state("");
    let saving = $state(false);
    let errors = $state<Record<string, string>>({});

    $effect(() => {
        if (show) {
            errors = {};
            if (milestone) {
                name = milestone.name;
                description = milestone.description || "";
                targetDate = milestone.targetDate || "";
                targetTime = (milestone as any).targetTime || "";
            } else {
                name = "";
                description = "";
                targetDate = "";
                targetTime = "";
            }
        }
    });

    function handleSave() {
        const validation = milestoneFormSchema.safeParse({
            name,
            description,
            targetDate,
            targetTime,
        });
        if (!validation.success) {
            const fieldErrors: Record<string, string> = {};
            validation.error.issues.forEach((issue) => {
                if (issue.path[0])
                    fieldErrors[issue.path[0] as string] = issue.message;
            });
            errors = fieldErrors;
            return;
        }
        if (onSave) {
            onSave({
                name: name.trim(),
                description: description.trim() || null,
                targetDate: targetDate || null,
                targetTime: targetTime || null,
            });
        }
    }
</script>

<Modal
    bind:open={show}
    title={milestone ? t('taskList.editTask') : t('taskList.addTask')}
    subtitle={t('taskList.modalSubtitle')}
    {onClose}
    maxWidth="480px"
    panelPadding="20px"
>
    {#snippet children()}
        <div class="flex flex-col gap-4">
            <div class="flex flex-col gap-1.5">
                <Input
                    label="Nama Task *"
                    placeholder="Contoh: Mobilisasi alat berat"
                    bind:value={name}
                    disabled={saving}
                    error={errors.name}
                />
            </div>
            <div class="flex flex-col gap-1.5">
                <Textarea
                    label={t('properties.description')}
                    rows={2}
                    placeholder="Opsional..."
                    bind:value={description}
                    disabled={saving}
                />
            </div>
            <div class="flex gap-4">
                <div class="flex-1 flex flex-col gap-1.5">
                    <DatePicker
                        bind:value={targetDate}
                        label={t('events.datePickerTitle')}
                        placeholder={t('procurement.deadlinePlaceholder')}
                        disabled={saving}
                    />
                </div>
                <div class="w-1/3 flex flex-col gap-1.5">
                    <DateTimePicker
                        mode="time"
                        bind:value={targetTime}
                        label="Due Time"
                        align="right"
                        disabled={saving}
                    />
                </div>
            </div>
            <div
                class="flex items-center justify-end gap-3 pt-3 border-t border-(--glass-border)"
            >
                <Button
                    variant="ghost"
                    size="md"
                    onclick={onClose}
                    disabled={saving}>{t('common.cancel')}</Button
                >
                <Button
                    variant="primary"
                    size="md"
                    onclick={handleSave}
                    disabled={!name.trim() || saving}
                    >{milestone ? t('common.save') : t('common.add')}</Button
                >
            </div>
        </div>
    {/snippet}
</Modal>
