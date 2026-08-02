<script lang="ts">
    import Modal from "$lib/components/atoms/Modal.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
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
    let saving = $state(false);
    let errors = $state<Record<string, string>>({});

    $effect(() => {
        if (show) {
            errors = {};
            if (milestone) {
                name = milestone.name;
                description = milestone.description || "";
                targetDate = milestone.targetDate || "";
            } else {
                name = "";
                description = "";
                targetDate = "";
            }
        }
    });

    function handleSave() {
        const validation = milestoneFormSchema.safeParse({
            name,
            description,
            targetDate,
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
            });
        }
    }
</script>

<Modal
    bind:open={show}
    title={milestone ? "Edit Task" : "Tambah Task"}
    subtitle="Buat atau edit task untuk proyek ini."
    {onClose}
    maxWidth="480px"
    panelPadding="20px"
>
    {#snippet children()}
        <div class="flex flex-col gap-4">
            <div class="flex flex-col gap-1.5">
                <label for="task-name" class="text-[12px] font-bold text-(--text-main)"
                    >Nama Task <span class="text-red-500">*</span></label
                >
                <input
                    id="task-name"
                    type="text"
                    placeholder="Contoh: Mobilisasi alat berat"
                    bind:value={name}
                    disabled={saving}
                    class="w-full h-[38px] px-3 rounded-[10px] border-[1.5px] border-(--glass-border) bg-(--bg-card) text-(--text-main) text-[13px] font-semibold outline-none transition-all focus:border-(--accent) focus:ring-3 focus:ring-(--accent-dim) box-border"
                />
                {#if errors.name}<span class="text-[11px] font-medium text-red-500">{errors.name}</span
                    >{/if}
            </div>
            <div class="flex flex-col gap-1.5">
                <label for="task-desc" class="text-[12px] font-bold text-(--text-main)">{t('properties.description')}</label>
                <textarea
                    id="task-desc"
                    rows="2"
                    placeholder="Opsional..."
                    bind:value={description}
                    disabled={saving}
                    class="w-full px-3 py-2.5 rounded-[10px] border-[1.5px] border-(--glass-border) bg-(--bg-card) text-(--text-main) text-[13px] font-semibold outline-none transition-all focus:border-(--accent) focus:ring-3 focus:ring-(--accent-dim) box-border h-auto resize-none font-inherit"></textarea>
            </div>
            <div class="flex flex-col gap-1.5">
                <label for="task-deadline" class="text-[12px] font-bold text-(--text-main)">{t('events.datePickerTitle')}</label>
                <input
                    id="task-deadline"
                    type="date"
                    bind:value={targetDate}
                    disabled={saving}
                    class="w-full h-[38px] px-3 rounded-[10px] border-[1.5px] border-(--glass-border) bg-(--bg-card) text-(--text-main) text-[13px] font-semibold outline-none transition-all focus:border-(--accent) focus:ring-3 focus:ring-(--accent-dim) box-border"
                />
            </div>
            <div
                class="flex items-center justify-end gap-3 pt-3 border-t border-(--glass-border)"
            >
                <Button
                    variant="ghost"
                    size="md"
                    onclick={onClose}
                    disabled={saving}>Batal</Button
                >
                <Button
                    variant="primary"
                    size="md"
                    onclick={handleSave}
                    disabled={!name.trim() || saving}
                    >{milestone ? "Simpan" : "Tambah"}</Button
                >
            </div>
        </div>
    {/snippet}
</Modal>
