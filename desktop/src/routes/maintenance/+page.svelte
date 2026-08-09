<script lang="ts">
    import TicketListPage from "../../features/operations/ticket/read/Index.svelte";
    import { createTicketStore } from "../../features/operations/ticket/read/stores/ticket.stores";
    import { createTicketFormStore } from "../../shared/stores/ticket-form.stores";

    const ticketStore = createTicketStore();
    const ticketFormStore = createTicketFormStore(ticketStore);
</script>

<TicketListPage {ticketStore} {ticketFormStore} />
