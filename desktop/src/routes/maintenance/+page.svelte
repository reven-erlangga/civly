<script lang="ts">
    import TicketListPage from "../../features/operations/ticket/pages/TicketListPage.svelte";
    import { createTicketStore } from "../../features/operations/ticket/stores/ticket.stores";
    import { createTicketFormStore } from "../../features/operations/ticket/stores/ticket-form.stores";

    const ticketStore = createTicketStore();
    const ticketFormStore = createTicketFormStore(ticketStore);
</script>

<TicketListPage {ticketStore} {ticketFormStore} />
