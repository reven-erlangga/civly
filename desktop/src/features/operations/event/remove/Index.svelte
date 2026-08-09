<script lang="ts">
    import DeleteEventModal from "./parts/DeleteEventModal.svelte";

    interface Props {
        onDeleted?: (id: string) => void;
    }

    let { onDeleted = () => {} }: Props = $props();
</script>

<DeleteEventModal {onDeleted} />
