<script lang="ts">
    import DeleteProcurementModal from "./parts/DeleteProcurementModal.svelte";

    type ProcurementFetchStore = ReturnType<
        typeof import("../read/stores/procurement-fetch.stores").createProcurementFetchStore
    >;

    interface Props {
        fetchStore: ProcurementFetchStore;
        onDeleted?: () => void;
    }

    let { fetchStore, onDeleted = () => {} }: Props = $props();
</script>

<DeleteProcurementModal {fetchStore} {onDeleted} />
