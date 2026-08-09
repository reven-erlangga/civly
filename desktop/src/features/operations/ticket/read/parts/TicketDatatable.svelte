<script lang="ts">
    import { fade } from "svelte/transition";
    import { Search, Ticket } from "@lucide/svelte";
    import Input from "$lib/components/atoms/Input.svelte";
    import TicketGrid from "./TicketGrid.svelte";
    import TicketSkeleton from "./TicketSkeleton.svelte";
    import { t } from "$lib/utils/i18n";

    interface Props {
        ticketStore: ReturnType<
            typeof import("../stores/ticket.stores").createTicketStore
        >;
        ticketFormStore: ReturnType<
            typeof import("../../../../../shared/stores/ticket-form.stores").createTicketFormStore
        >;
    }

    let { ticketStore, ticketFormStore }: Props = $props();

    let searchQuery = $derived(ticketStore.searchQuery);
    let selectedStatus = $derived(ticketStore.selectedStatus);
    let selectedPriority = $derived(ticketStore.selectedPriority);
    let filteredTickets = $derived(ticketStore.filteredTickets);
    let isLoading = $derived(ticketStore.isLoading);
</script>

<div class="flex flex-col gap-6 w-full">
    <!-- Filter & Search Controls -->
    <div class="p-5 flex flex-col gap-4 bg-[var(--bg-window)] backdrop-blur-(--glass-blur) border border-[var(--glass-border)] rounded-[var(--radius-floating)]">
        <Input
            placeholder={t('ticket.searchPlaceholder')}
            bind:value={$searchQuery}
        >
            {#snippet prefix()}
                <Search size="16" />
            {/snippet}
        </Input>

        <div class="flex flex-wrap gap-6 justify-between items-center">
            <!-- Status Filter -->
            <div class="flex items-center gap-3">
                <span class="text-[calc(11px*var(--text-scale))] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">{t('project.status')}:</span>
                <div class="flex bg-[var(--bg-card)] p-[3px] rounded-[10px] border border-[var(--glass-border)] flex-wrap gap-1">
                    {#each [
                        { label: "Semua", value: "All" },
                        { label: "Open", value: "OPEN" },
                        { label: "In Progress", value: "IN_PROGRESS" },
                        { label: "Resolved", value: "RESOLVED" },
                        { label: "Closed", value: "CLOSED" }
                    ] as status}
                        <button
                            class="px-3 py-1.5 rounded-lg text-[calc(12px*var(--text-scale))] font-semibold transition-all duration-200 {$selectedStatus === status.value ? 'bg-(--accent) text-white shadow-sm font-bold' : 'bg-transparent text-[var(--text-muted)] hover:text-[var(--text-main)]'}"
                            onclick={() => ticketStore.setSelectedStatus(status.value)}
                        >
                            {status.label}
                        </button>
                    {/each}
                </div>
            </div>

            <!-- Priority Filter -->
            <div class="flex items-center gap-3">
                <span class="text-[calc(11px*var(--text-scale))] font-extrabold text-[var(--text-dim)] uppercase tracking-wider">{t('project.priority')}:</span>
                <div class="flex bg-[var(--bg-card)] p-[3px] rounded-[10px] border border-[var(--glass-border)] flex-wrap gap-1">
                    {#each [
                        { label: "Semua", value: "All" },
                        { label: "Low", value: "LOW" },
                        { label: "Medium", value: "MEDIUM" },
                        { label: "High", value: "HIGH" },
                        { label: "Critical", value: "CRITICAL" }
                    ] as priority}
                        <button
                            class="px-3 py-1.5 rounded-lg text-[calc(12px*var(--text-scale))] font-semibold transition-all duration-200 {$selectedPriority === priority.value ? 'bg-(--accent) text-white shadow-sm font-bold' : 'bg-transparent text-[var(--text-muted)] hover:text-[var(--text-main)]'}"
                            onclick={() => ticketStore.setSelectedPriority(priority.value)}
                        >
                            {priority.label}
                        </button>
                    {/each}
                </div>
            </div>
        </div>
    </div>

    <!-- Data Section -->
    {#if $isLoading}
        <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
            <TicketSkeleton type="list" />
            <TicketSkeleton type="list" />
            <TicketSkeleton type="list" />
        </div>
    {:else if $filteredTickets.length > 0}
        <TicketGrid tickets={$filteredTickets} onOpen={(t) => ticketStore.openDetail(t.id)} />
    {:else}
        <div class="py-[60px] px-5 text-center flex flex-col items-center gap-3 bg-[var(--bg-window)] backdrop-blur-(--glass-blur) border border-[var(--glass-border)] rounded-[var(--radius-floating)]" transition:fade>
            <Ticket size={48} class="text-(--text-dim)" />
            <h3 class="text-[calc(18px*var(--text-scale))] font-bold text-[var(--text-main)]">{t('ticket.empty')}</h3>
            <p class="text-[calc(13px*var(--text-scale))] text-[var(--text-dim)] max-w-[350px]">
                Cobalah untuk mengubah filter pencarian Anda atau buat ticket baru.
            </p>
        </div>
    {/if}
</div>
