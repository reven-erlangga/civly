<script lang="ts">
    import Modal from "$lib/components/atoms/Modal.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import WizardStep from "$lib/components/molecules/WizardStep.svelte";
    import { fade } from "svelte/transition";
    import type { Project, CreateProjectInput, UpdateProjectInput } from "../types/project.type";
    import { t } from "$lib/utils/i18n";

    let { open = $bindable(false), project = null, onSave }: {
        open?: boolean;
        project?: Project | null;
        onSave: (input: CreateProjectInput | UpdateProjectInput) => Promise<void>;
    } = $props();

    let name = $state("");
    let description = $state("");
    let budget = $state(0);
    let deadline = $state("");
    let status = $state("draft");
    let priority = $state("medium");
    let serviceProvider = $state("");
    let notes = $state("");
    let saving = $state(false);
    let currentStep = $state(0);

    const fieldId = (field: string) => `project-${field}-${Math.random().toString(36).slice(2, 6)}`;

    $effect(() => {
        if (open) {
            currentStep = 0;
            if (project) {
                name = project.name;
                description = project.description || "";
                budget = project.budget;
                deadline = project.deadline || "";
                status = project.status;
                priority = project.priority;
                serviceProvider = project.serviceProvider || "";
                notes = project.notes || "";
            } else {
                name = ""; description = ""; budget = 0; deadline = "";
                status = "draft"; priority = "medium";
                serviceProvider = ""; notes = "";
            }
        }
    });

    async function handleSave() {
        if (!name.trim()) return;
        saving = true;
        const input: any = {
            name: name.trim(),
            description: description.trim() || null,
            budget,
            deadline: deadline || null,
            status,
            priority,
            serviceProvider: serviceProvider.trim() || null,
            notes: notes.trim() || null,
        };
        try {
            if (project) {
                const updateInput: any = {};
                if (input.name !== project.name) updateInput.name = input.name;
                updateInput.description = input.description;
                updateInput.budget = input.budget;
                updateInput.deadline = input.deadline;
                updateInput.status = input.status;
                updateInput.priority = input.priority;
                updateInput.serviceProvider = input.serviceProvider;
                updateInput.notes = input.notes;
                await onSave(updateInput);
            } else {
                await onSave(input);
            }
        } catch (e: any) {
            alert(e.message || "Error saving");
        } finally {
            saving = false;
        }
    }
</script>

<Modal bind:open maxWidth="520px" title={project ? (t('project.editProject') || 'Edit Project') : (t('project.addProject') || 'New Project')}
    subtitle={project ? `${project.code} — ${project.name}` : (t('project.formSubtitle') || 'Fill in the project details')}>
    {#snippet children()}
        <WizardStep
            steps={["Detail", "Lainnya"]}
            current={currentStep}
            onnext={() => currentStep++}
            onback={() => currentStep--}
            onsubmit={handleSave}
            isSubmitting={saving}
            canNext={currentStep === 0 ? Boolean(name.trim()) : true}
        >
            {#if currentStep === 0}
                <div class="form-grid">
                    <div class="field full">
                        <label for="project-name">{t('project.name') || 'Project Name'}</label>
                        <input id="project-name" bind:value={name} placeholder="e.g. Pembangunan Jembatan" />
                    </div>
                    <div class="field full">
                        <label for="project-desc">{t('project.description') || 'Description'}</label>
                        <textarea id="project-desc" bind:value={description} rows="3" placeholder="Project description"></textarea>
                    </div>
                    <div class="field">
                        <label for="project-budget">{t('project.budget') || 'Budget (IDR)'}</label>
                        <input id="project-budget" type="number" bind:value={budget} min="0" step="1000000" />
                    </div>
                    <div class="field">
                        <label for="project-deadline">{t('project.deadline') || 'Deadline'}</label>
                        <input id="project-deadline" type="date" bind:value={deadline} />
                    </div>
                </div>
            {:else}
                <div class="form-grid">
                    <div class="field">
                        <label for="project-status">{t('project.status') || 'Status'}</label>
                        <select id="project-status" bind:value={status}>
                            <option value="draft">{t('common.draft')}</option>
                            <option value="active">{t('common.active')}</option>
                            <option value="completed">{t('common.completed')}</option>
                            <option value="cancelled">{t('common.cancelled')}</option>
                        </select>
                    </div>
                    <div class="field">
                        <label for="project-priority">{t('project.priority') || 'Priority'}</label>
                        <select id="project-priority" bind:value={priority}>
                            <option value="low">{t('ticket.low')}</option>
                            <option value="medium">{t('ticket.medium')}</option>
                            <option value="high">{t('ticket.high')}</option>
                        </select>
                    </div>
                    <div class="field full">
                        <label for="project-provider">{t('project.serviceProvider') || 'Service Provider'}</label>
                        <input id="project-provider" bind:value={serviceProvider} placeholder="e.g. PT. Contractor" />
                    </div>
                    <div class="field full">
                        <label for="project-notes">{t('project.notes') || 'Notes'}</label>
                        <textarea id="project-notes" bind:value={notes} rows="2" placeholder="Additional notes"></textarea>
                    </div>
                </div>
            {/if}
        </WizardStep>
    {/snippet}
</Modal>

<style>
    .form-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 16px;
    }

    .field.full { grid-column: 1 / -1; }

    .field { display: flex; flex-direction: column; gap: 6px; }
    .field label {
        font-size: 11px;
        font-weight: 800;
        color: var(--text-dim);
        text-transform: uppercase;
        letter-spacing: 0.06em;
    }

    .field input, .field select, .field textarea {
        padding: 10px 14px;
        border-radius: 10px;
        border: 1.5px solid var(--glass-border);
        background: var(--bg-card);
        color: var(--text-main);
        font-size: 13px;
        font-weight: 600;
        outline: none;
        transition: border-color 0.2s;
        font-family: inherit;
        width: 100%;
        box-sizing: border-box;
    }

    .field input:focus, .field select:focus, .field textarea:focus {
        border-color: var(--accent);
    }

    .field textarea { resize: vertical; min-height: 60px; }

    .form-actions {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
        margin-top: 24px;
        padding-top: 16px;
        border-top: 1px solid var(--glass-border);
    }
</style>
