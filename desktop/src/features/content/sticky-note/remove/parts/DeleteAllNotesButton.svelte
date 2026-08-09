<script lang="ts">
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import { t } from "$lib/utils/i18n";
    import { removingAll, removeAllNotes } from "../stores/remove-sticky-note.stores";
</script>

<button
    class="bg-red-500/10 hover:bg-red-500/20 text-red-500 px-3.5 py-2 rounded-xl font-bold text-[calc(13px*var(--text-scale))] flex items-center gap-1.5 transition-all duration-200 border border-red-500/20 shrink-0 cursor-pointer disabled:opacity-60"
    onclick={() => removeAllNotes()}
    disabled={$removingAll}
    title={t('stickyNote.deleteAll')}
    type="button"
>
    <DynamicIcon name="trash" size={15} />
    {t('stickyNote.deleteAll')}
</button>
