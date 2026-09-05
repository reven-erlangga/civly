<script lang="ts">
    import { Input, Modal } from "$lib/components/atoms";
    import type {
        CreateEventInput,
        EventDateParts,
        Event,
    } from "../../../../features/operations/event/shared/types/event.type";
    import { eventFormSchema } from "../../../../features/operations/event/shared/schemas/event.schema";
    import { forms, buttons } from "$lib/guidelines";
    import { t } from "$lib/utils/i18n";

    let {
        open = false,
        selectedDate = null,
        event = null,
        projectId = "",
        onClose = () => {},
        onSave = (_payload: CreateEventInput) => {},
    } = $props<{
        open?: boolean;
        selectedDate?: EventDateParts | null;
        event?: Event | null;
        projectId?: string;
        onClose?: () => void;
        onSave?: (payload: CreateEventInput) => void;
    }>();

    let draft = $state<CreateEventInput>({
        title: "",
        description: "",
        eventDate: "",
        projectId: "",
    });

    let errors = $state<Record<string, string>>({});

    $effect(() => {
        if (event) {
            const d = new Date(event.eventDate);
            const pad = (n: number) => n.toString().padStart(2, "0");
            draft = {
                title: event.title,
                description: event.description ?? "",
                eventDate: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`,
                projectId: event.projectId || projectId,
            };
        } else if (selectedDate) {
            const { day, month, year } = selectedDate;
            const pad = (n: number) => n.toString().padStart(2, "0");
            draft = {
                title: "",
                description: "",
                eventDate: `${year}-${pad(month + 1)}-${pad(day)}T09:00`,
                projectId,
            };
        }
        errors = {};
    });

    function handleSave() {
        const validation = eventFormSchema.safeParse(draft);
        if (!validation.success) {
            const fieldErrors: Record<string, string> = {};
            validation.error.issues.forEach((issue) => {
                if (issue.path[0])
                    fieldErrors[issue.path[0] as string] = issue.message;
            });
            errors = fieldErrors;
            return;
        }

        onSave({
            title: draft.title.trim(),
            description: (draft.description ?? "").trim() || undefined,
            eventDate: new Date(draft.eventDate).toISOString(),
            projectId: draft.projectId || undefined,
        });
    }
</script>

<Modal
    {open}
    title={event ? "Event Details" : "Create New Event"}
    {onClose}
    maxWidth="520px"
    panelPadding="28px"
    overlayBlur="8px"
>
    {#snippet children()}
        <div class="flex flex-col gap-5">
            {#if selectedDate}
                <p class="text-[calc(13px*var(--text-scale))] font-bold text-(--text-dim) m-0">
                    {selectedDate.day}/{selectedDate.month + 1}/{selectedDate.year}
                </p>
            {/if}

            <div class="flex flex-col gap-5">
                <div class={forms.fieldGroup}>
                    <span class={forms.fieldLabelUppercase}>{t('events.title')}</span>
                    <Input
                        bind:value={draft.title}
                        placeholder={t('events.formTitlePlaceholder')}
                    />
                    {#if errors.title}<span class={forms.fieldError}
                            >{errors.title}</span
                        >{/if}
                </div>

                <div class={forms.fieldGroup}>
                    <span class={forms.fieldLabelUppercase}>{t('events.datePickerTitle')}</span>
                    <input
                        class={forms.nativeInput}
                        type="datetime-local"
                        bind:value={draft.eventDate}
                    />
                    {#if errors.eventDate}<span class={forms.fieldError}
                            >{errors.eventDate}</span
                        >{/if}
                </div>

                <div class={forms.fieldGroup}>
                    <span class={forms.fieldLabelUppercase}>{t('properties.description')}</span>
                    <textarea
                        class={forms.textareaInput}
                        bind:value={draft.description}
                        placeholder={t('events.formDescPlaceholder')}
                    ></textarea>
                </div>
            </div>

            <div class="flex justify-end gap-2.5">
                <button
                    class={buttons.actionGhost}
                    type="button"
                    onclick={onClose}>Discard</button
                >
                <button
                    class={buttons.actionPrimary}
                    type="button"
                    disabled={!draft.title.trim() || !draft.eventDate}
                    onclick={handleSave}
                >
                    {event ? "Update Event" : "Save Event"}
                </button>
            </div>
        </div>
    {/snippet}
</Modal>
