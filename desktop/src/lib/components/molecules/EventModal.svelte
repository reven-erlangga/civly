<script lang="ts">
    import Input from "$lib/components/atoms/Input.svelte";
    import Modal from "$lib/components/atoms/Modal.svelte";
    import type {
        CreateEventInput,
        EventDateParts,
        Event,
    } from "../../../features/operations/event/shared/types/event.type";
    import { eventFormSchema } from "../../../features/operations/event/shared/schemas/event.schema";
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
        <div class="form-shell">
            {#if selectedDate}
                <p class="date-label">
                    {selectedDate.day}/{selectedDate.month +
                        1}/{selectedDate.year}
                </p>
            {/if}

            <div class="field-list">
                <div class="field">
                    <span class="field-label">{t('events.title')}</span>
                    <Input
                        bind:value={draft.title}
                        placeholder={t('events.formTitlePlaceholder')}
                    />
                    {#if errors.title}<span class="field-err"
                            >{errors.title}</span
                        >{/if}
                </div>

                <div class="field">
                    <span class="field-label">{t('events.datePickerTitle')}</span>
                    <input
                        class="native-input"
                        type="datetime-local"
                        bind:value={draft.eventDate}
                    />
                    {#if errors.eventDate}<span class="field-err"
                            >{errors.eventDate}</span
                        >{/if}
                </div>

                <div class="field">
                    <span class="field-label">{t('properties.description')}</span>
                    <textarea
                        class="textarea-input"
                        bind:value={draft.description}
                        placeholder={t('events.formDescPlaceholder')}
                    ></textarea>
                </div>
            </div>

            <div class="action-row">
                <button
                    class="action-button ghost"
                    type="button"
                    onclick={onClose}>Discard</button
                >
                <button
                    class="action-button primary"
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

<style>
    .form-shell {
        display: flex;
        flex-direction: column;
        gap: 20px;
    }
    .date-label {
        margin: 0;
        font-size: calc(13px*var(--text-scale));
        font-weight: 700;
        color: var(--text-dim);
    }
    .field-list {
        display: flex;
        flex-direction: column;
        gap: 20px;
    }
    .field {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }
    .field-label {
        font-size: calc(11px*var(--text-scale));
        font-weight: 800;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: var(--text-dim);
    }
    .native-input,
    .textarea-input {
        width: 100%;
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
        border-radius: 14px;
        color: var(--text-main);
        font-family: inherit;
        font-size: calc(14px*var(--text-scale));
        outline: none;
        transition: all 0.2s;
    }
    .native-input {
        height: 42px;
        padding: 0 14px;
    }
    .textarea-input {
        min-height: 112px;
        padding: 12px 14px;
        resize: vertical;
    }
    .native-input:focus,
    .textarea-input:focus {
        border-color: var(--accent);
        background: var(--bg-window);
    }
    .field-err {
        font-size: calc(11px*var(--text-scale));
        font-weight: 500;
        color: #ef4444;
        margin: 0;
    }
    .action-row {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
    }
    .action-button {
        height: 40px;
        padding: 0 16px;
        border-radius: 12px;
        font-size: calc(13px*var(--text-scale));
        font-weight: 700;
        transition: all 0.2s;
    }
    .action-button.ghost {
        color: var(--text-dim);
        background: transparent;
    }
    .action-button.ghost:hover {
        color: var(--text-main);
        background: var(--bg-card);
    }
    .action-button.primary {
        color: #fff;
        background: var(--accent);
        box-shadow: var(--shadow-accent-md);
    }
    .action-button.primary:disabled {
        opacity: 0.55;
        cursor: not-allowed;
        box-shadow: none;
    }
</style>
