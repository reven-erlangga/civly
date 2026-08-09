<script lang="ts">
    import EventModal from "$lib/components/molecules/EventModal.svelte";
    import type { CreateEventInput, Event } from "../shared/types/event.type";

    let {
        open = false,
        event = null,
        projectId = "",
        onClose = () => {},
        onSave = () => {},
    } = $props<{
        open?: boolean;
        event?: Event | null;
        projectId?: string;
        onClose?: () => void;
        onSave?: (payload: CreateEventInput) => void;
    }>();
</script>

<EventModal {open} {event} {projectId} {onClose} {onSave} />
