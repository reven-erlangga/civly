<script lang="ts">
    import { onMount } from "svelte";
    import { Plus, Sparkles } from "@lucide/svelte";
    import TicketHeader from "./parts/TicketHeader.svelte";
    import TicketDatatable from "./parts/TicketDatatable.svelte";
    import TicketTipsModalPage from "./parts/TicketTipsModalPage.svelte";
    import CreateTicket from "../create/Index.svelte";
    import EditTicket from "../edit/Index.svelte";
    import RemoveTicket from "../remove/Index.svelte";
    import TicketDetailModalPage from "./parts/TicketDetailModalPage.svelte";
    import { t } from "$lib/utils/i18n";

    interface Props {
        ticketStore: ReturnType<
            typeof import("./stores/ticket.stores").createTicketStore
        >;
        ticketFormStore: ReturnType<
            typeof import("../../../../shared/stores/ticket-form.stores").createTicketFormStore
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
        title={t('ticket.title')}
        subtitle={t('ticket.subtitle')}
    >
        {#snippet right()}
            <div class="flex items-center gap-3">
                <button
                    class="bg-[var(--bg-card)] text-[var(--text-main)] border border-[var(--glass-border)] px-[16px] py-[10px] rounded-[var(--radius-md)] font-bold text-[calc(13px*var(--text-scale))] flex items-center gap-2 transition-all duration-200 hover:bg-[var(--accent-dim)] hover:text-[var(--accent)]"
                    onclick={() => (showTipsModal = true)}
                >
                    <Sparkles size="16" />
                    Tips & Bantuan
                </button>

                <button
                    class="bg-[var(--accent)] text-white px-[18px] py-[10px] rounded-[var(--radius-md)] font-bold text-[calc(13px*var(--text-scale))] flex items-center gap-2 transition-all duration-200 shadow-(--shadow-accent-sm) hover:opacity-90 hover:-translate-y-[1px]"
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
<CreateTicket {ticketStore} {ticketFormStore} />
<EditTicket {ticketStore} {ticketFormStore} />
<RemoveTicket {ticketStore} />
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
