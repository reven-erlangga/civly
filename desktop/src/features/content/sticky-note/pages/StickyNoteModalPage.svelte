<script lang="ts">
    import Modal from "$lib/components/atoms/Modal.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import Alert from "$lib/components/atoms/Alert.svelte";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import { createStickyNoteFormStore } from "../stores/sticky-note-form.stores";
    import { t } from "$lib/utils/i18n";

    let { open = $bindable(false), mainStore, onClose = () => {} } = $props<{
        open?: boolean;
        mainStore: any;
        onClose?: () => void;
    }>();

    const formStore = createStickyNoteFormStore(mainStore);
    const { data, errors, editingNote, isLoading, status, message } = formStore;

    const colorOptions = [
        { name: "Classic Yellow", value: "#fff475", border: "#f6e05e" },
        { name: "Charcoal Dark", value: "#333333", border: "#444444" },
        { name: "Mint Green", value: "#ccff00", border: "#b8e600" },
        { name: "Soft Pink", value: "#ff7eb9", border: "#f668a8" },
        { name: "Sky Blue", value: "#7afcff", border: "#5ee6eb" }
    ];

    $effect(() => {
        if (open) {
            if (mainStore.selectedNote) {
                formStore.startEdit(mainStore.selectedNote);
            } else {
                formStore.startCreate();
            }
        }
    });

    async function handleSave() {
        const success = await formStore.submitForm();
        if (success) {
            onClose();
        }
    }
</script>

<Modal bind:open={open} title={$editingNote ? "Edit Catatan Tempel" : "Catatan Tempel Baru"} {onClose} maxWidth="480px" panelPadding="24px">
    {#snippet children()}
        <div class="flex flex-col gap-5">
            {#if $status === "error" && $message}
                <Alert type="error" message={$message} />
            {/if}

            <!-- Title Field -->
            <div class="flex flex-col gap-1.5">
                <label for="sticky-title" class="text-[11px] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">
                    Judul Catatan
                </label>
                <input
                    id="sticky-title"
                    type="text"
                    placeholder="Judul singkat..."
                    value={$data.title}
                    oninput={(e) => formStore.updateField("title", e.currentTarget.value)}
                    class="bg-[var(--bg-card)] border border-[var(--glass-border)] rounded-xl px-4 py-3 text-[13.5px] text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] {$errors.title ? 'border-[#ff453a]' : ''}"
                />
                {#if $errors.title}
                    <span class="text-[11px] font-semibold text-[#ff453a] px-1 animate-fadeIn">{$errors.title}</span>
                {/if}
            </div>

            <!-- Content Field -->
            <div class="flex flex-col gap-1.5">
                <label for="sticky-content" class="text-[11px] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">
                    Konten Catatan
                </label>
                <textarea
                    id="sticky-content"
                    rows="5"
                    placeholder="Tuliskan catatan atau instruksi di sini..."
                    value={$data.content}
                    oninput={(e) => formStore.updateField("content", e.currentTarget.value)}
                    class="bg-[var(--bg-card)] border border-[var(--glass-border)] rounded-xl px-4 py-3 text-[13.5px] text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] {$errors.content ? 'border-[#ff453a]' : ''}"
                ></textarea>
                {#if $errors.content}
                    <span class="text-[11px] font-semibold text-[#ff453a] px-1 animate-fadeIn">{$errors.content}</span>
                {/if}
            </div>

            <!-- Color Palette Picker -->
            <div class="flex flex-col gap-2">
                <span class="text-[11px] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">
                    Warna Tema Pastelly
                </span>
                <div class="flex items-center gap-3">
                    {#each colorOptions as c}
                        <button
                            type="button"
                            title={c.name}
                            onclick={() => formStore.updateField("color", c.value)}
                            class="w-9 h-9 rounded-full transition-all duration-200 flex items-center justify-center cursor-pointer hover:scale-110 {$data.color === c.value ? 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--bg-card)] scale-105' : ''}"
                            style="background-color: {c.value}; border: 1.5px solid {c.border};"
                        >
                            {#if $data.color === c.value}
                                <DynamicIcon name="check" size={16} />
                            {/if}
                        </button>
                    {/each}
                </div>
            </div>

            <!-- Modal Footer Buttons -->
            <div class="flex justify-end gap-3 pt-4 border-t border-[var(--glass-border)] mt-2">
                <Button variant="secondary" onclick={onClose} class="px-5 py-2.5">{t('common.cancel')}</Button>
                <Button variant="primary" onclick={handleSave} disabled={$isLoading} class="px-6 py-2.5 shadow-[0_4px_12px_rgba(10,132,255,0.2)]">
                    {$isLoading ? "Menyimpan..." : "Simpan Catatan"}
                </Button>
            </div>
        </div>
    {/snippet}
</Modal>
