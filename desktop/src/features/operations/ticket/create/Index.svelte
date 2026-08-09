<script lang="ts">
    import TicketModal from "$lib/components/molecules/TicketModal.svelte";
    import { createTicketStore } from "../read/stores/ticket.stores";
    import { createTicketFormStore } from "../../../../shared/stores/ticket-form.stores";

    let { ticketStore, ticketFormStore } = $props<{
        ticketStore: ReturnType<typeof createTicketStore>;
        ticketFormStore: ReturnType<typeof createTicketFormStore>;
    }>();
</script>

<TicketModal {ticketStore} {ticketFormStore} mode="create" />
