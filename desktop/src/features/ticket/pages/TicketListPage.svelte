<script lang="ts">
    import { onMount } from "svelte";
    import { Plus, Sparkles } from "@lucide/svelte";
    import TicketHeader from "../components/TicketHeader.svelte";
    import TicketDatatable from "../components/TicketDatatable.svelte";
    import TicketTipsModalPage from "./TicketTipsModalPage.svelte";
    import TicketModalPage from "./TicketModalPage.svelte";
    import TicketDetailModalPage from "./TicketDetailModalPage.svelte";

    interface Props {
        ticketStore: ReturnType<
            typeof import("../stores/ticket.store").createTicketStore
        >;
        ticketFormStore: ReturnType<
            typeof import("../stores/ticket-form.store").createTicketFormStore
        >;
    }

    let { ticketStore, ticketFormStore }: Props = $props();

    let showTipsModal = $state(false);

    onMount(() => {
        ticketStore.loadTickets();
    });
</script>

<div class="flex flex-col gap-6 w-full max-w-[1200px] mx-auto animate-up" style="animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;">
    <!-- Header Section -->
    <TicketHeader
        title="Support & Maintenance Tickets"
        subtitle="Buat dan kelola laporan kendala operasional serta fasilitas kantor."
    >
        {#snippet right()}
            <div class="flex items-center gap-3">
                <button
                    class="bg-[var(--bg-card)] text-[var(--text-main)] border border-[var(--glass-border)] px-[16px] py-[10px] rounded-[var(--radius-md)] font-bold text-[13px] flex items-center gap-2 transition-all duration-200 hover:bg-[var(--accent-dim)] hover:text-[var(--accent)]"
                    onclick={() => (showTipsModal = true)}
                >
                    <Sparkles size="16" />
                    Tips & Bantuan
                </button>

                <button
                    class="bg-[var(--accent)] text-white px-[18px] py-[10px] rounded-[var(--radius-md)] font-bold text-[13px] flex items-center gap-2 transition-all duration-200 shadow-[0_4px_12px_rgba(10,132,255,0.2)] hover:opacity-90 hover:-translate-y-[1px]"
                    onclick={() => {
                        ticketFormStore.startCreate();
                        ticketStore.openCreate();
                    }}
                >
                    <Plus size="16" strokeWidth="2.5" />
                    Buat Ticket
                </button>
            </div>
        {/snippet}
    </TicketHeader>

    <!-- Grid / Datatable Section -->
    <TicketDatatable {ticketStore} {ticketFormStore} />
</div>

<TicketTipsModalPage bind:open={showTipsModal} onClose={() => (showTipsModal = false)} />
<TicketModalPage {ticketStore} {ticketFormStore} />
<TicketDetailModalPage {ticketStore} {ticketFormStore} />

<style>
    @keyframes slideUp {
        from {
            opacity: 0;
            transform: translateY(12px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
</style>
