<script lang="ts">
    import TicketListPage from "../../features/ticket/pages/TicketListPage.svelte";
    import { createTicketStore } from "../../features/ticket/stores/ticket.store";
    import { createTicketFormStore } from "../../features/ticket/stores/ticket-form.store";

    const ticketStore = createTicketStore();
    const ticketFormStore = createTicketFormStore(ticketStore);
</script>

<TicketListPage {ticketStore} {ticketFormStore} />
