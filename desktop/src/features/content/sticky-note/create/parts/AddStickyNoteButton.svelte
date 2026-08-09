<script lang="ts">
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import { t } from "$lib/utils/i18n";
    import { isCreating, createQuickNote } from "../stores/create-sticky-note.stores";

    interface Props {
        /** Optional canvas element used to scroll to the newly added note. */
        canvasEl?: HTMLElement | null;
        /** Called with the new temp id (and its color) after the note is created. */
        onNoteCreated?: (tempId: string, color: string) => void;
    }

    let { canvasEl = null, onNoteCreated = () => {} }: Props = $props();

    async function handleAdd() {
        const tempId = `temp-${crypto.randomUUID()}`;
        const color = await createQuickNote(tempId);
        onNoteCreated(tempId, color);
        setTimeout(() => {
            if (canvasEl) {
                canvasEl.scrollTo({
                    top: canvasEl.scrollHeight,
                    behavior: "smooth",
                });
            }
        }, 50);
    }
</script>

<button
    class="bg-[var(--accent)] text-white px-4 py-2 rounded-xl font-bold text-[calc(13px*var(--text-scale))] flex items-center gap-2 transition-all duration-200 shadow-(--shadow-accent-sm) hover:opacity-90 hover:-translate-y-[1px] shrink-0 cursor-pointer disabled:opacity-60"
    onclick={handleAdd}
    disabled={$isCreating}
    type="button"
>
    <DynamicIcon name="plus" size={16} />
    {t('stickyNote.addSticky')}
</button>
