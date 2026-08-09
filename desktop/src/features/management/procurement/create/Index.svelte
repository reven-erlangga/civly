<script lang="ts">
    import ProcurementModal from "$lib/components/molecules/ProcurementModal.svelte";
    import type { Procurement } from "../shared/types/procurement.type";

    let { show = $bindable(false), onClose, onSaved } = $props<{
        show?: boolean;
        onClose?: () => void;
        onSaved?: (procurement: Procurement) => void;
    }>();
</script>

<ProcurementModal bind:show={show} {onClose} {onSaved} />
