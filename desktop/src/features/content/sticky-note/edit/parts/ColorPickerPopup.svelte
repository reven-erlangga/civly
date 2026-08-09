<script lang="ts">
    import { STICKY_NOTE_COLORS } from "../../shared/stores/sticky-note-colors.stores";
    import { pickColor } from "../stores/edit-sticky-note.stores";

    interface Props {
        noteId: string;
        currentColor?: string;
        isDark?: boolean;
    }

    let { noteId, currentColor = "", isDark = false }: Props = $props();
</script>

<div
    class="color-picker absolute top-10 right-1 z-50 rounded-xl p-2 shadow-2xl flex flex-wrap gap-1.5 w-[120px] border {isDark ? 'bg-[#222] border-white/10' : 'bg-white border-black/10'}"
    role="dialog"
>
    {#each STICKY_NOTE_COLORS as c}
        <button
            type="button"
            title={c.label}
            onclick={() => pickColor(noteId, c.value)}
            class="w-7 h-7 rounded-full border-2 transition-transform hover:scale-110 active:scale-95 cursor-pointer {currentColor === c.value ? 'border-blue-500 scale-110' : 'border-transparent'}"
            style="background-color: {c.value};"
        ></button>
    {/each}
</div>
