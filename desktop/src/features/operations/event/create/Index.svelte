<script lang="ts">
    import EventModal from "$lib/components/molecules/EventModal.svelte";
    import type { CreateEventInput, EventDateParts } from "../shared/types/event.type";

    let {
        open = false,
        selectedDate = null,
        projectId = "",
        onClose = () => {},
        onSave = () => {},
    } = $props<{
        open?: boolean;
        selectedDate?: EventDateParts | null;
        projectId?: string;
        onClose?: () => void;
        onSave?: (payload: CreateEventInput) => void;
    }>();
</script>

<EventModal {open} {selectedDate} {projectId} {onClose} {onSave} />
