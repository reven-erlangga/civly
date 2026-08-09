<script lang="ts">
    import ProcurementModal from "$lib/components/molecules/ProcurementModal.svelte";
    import type { Procurement } from "../shared/types/procurement.type";

    let { show = $bindable(false), procurement = null, onClose, onSaved } = $props<{
        show?: boolean;
        procurement?: Procurement | null;
        onClose?: () => void;
        onSaved?: (procurement: Procurement) => void;
    }>();
</script>

<ProcurementModal bind:show={show} editProcurement={procurement} {onClose} {onSaved} />
