<script lang="ts">
    import DeleteProjectModal from "./parts/DeleteProjectModal.svelte";

    interface Props {
        onDeleted?: (id: string) => void;
    }

    let { onDeleted = () => {} }: Props = $props();
</script>

<DeleteProjectModal {onDeleted} />
