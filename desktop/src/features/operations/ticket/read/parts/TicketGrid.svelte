<script lang="ts">
    import TicketCard from "./TicketCard.svelte";
    import type { Ticket } from "../../shared/types/ticket.type";

    let { tickets = [] as Ticket[], onOpen = (_t: Ticket) => {} } = $props<{
        tickets?: Ticket[];
        onOpen?: (t: Ticket) => void;
    }>();
</script>

<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
    {#each tickets as ticket (ticket.id)}
        <TicketCard {ticket} {onOpen} />
    {/each}
</div>
