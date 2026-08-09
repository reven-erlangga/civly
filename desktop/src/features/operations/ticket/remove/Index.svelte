<script lang="ts">
    import DeleteTicketModal from "./parts/DeleteTicketModal.svelte";

    let { ticketStore }: {
        ticketStore: ReturnType<
            typeof import("../read/stores/ticket.stores").createTicketStore
        >;
    } = $props();
</script>

<DeleteTicketModal {ticketStore} />
