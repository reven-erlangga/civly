<script lang="ts">
    import AddStickyNoteButton from "./parts/AddStickyNoteButton.svelte";

    interface Props {
        canvasEl?: HTMLElement | null;
        onNoteCreated?: (tempId: string, color: string) => void;
    }

    let { canvasEl = null, onNoteCreated = () => {} }: Props = $props();
</script>

<AddStickyNoteButton {canvasEl} {onNoteCreated} />
