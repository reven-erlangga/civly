<script lang="ts">
    import Modal from "$lib/components/atoms/Modal.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import Badge from "$lib/components/atoms/Badge.svelte";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import { Pencil, Trash2 } from "@lucide/svelte";
    import { t } from "$lib/utils/i18n";
    import { openConfirmDelete } from "../../remove/stores/remove-ticket.stores";

    interface Props {
        ticketStore: ReturnType<
            typeof import("../stores/ticket.stores").createTicketStore
        >;
        ticketFormStore: ReturnType<
            typeof import("../../../../../shared/stores/ticket-form.stores").createTicketFormStore
        >;
    }

    let { ticketStore, ticketFormStore }: Props = $props();

    let showDetailModal = $derived(ticketStore.showDetailModal);
    let selectedTicket = $derived(ticketStore.selectedTicket);
    let isLoading = $derived(ticketStore.isLoading);

    function handleEdit() {
        if ($selectedTicket) {
            ticketFormStore.startEdit($selectedTicket);
            ticketStore.closeDetailModal();
            ticketStore.openEdit($selectedTicket);
        }
    }

    function handleDelete() {
        if ($selectedTicket) {
            openConfirmDelete($selectedTicket);
        }
    }
</script>

<Modal
    open={$showDetailModal}
    title="Detail Ticket Support"
    onClose={() => ticketStore.closeDetailModal()}
    maxWidth="680px"
    panelPadding="24px"
>
    {#snippet children()}
        {#if $isLoading}
            <div class="flex flex-col items-center justify-center py-12 text-[var(--text-dim)] gap-3">
                <div class="w-8 h-8 rounded-xl bg-[var(--accent-dim)] text-[var(--accent)] flex items-center justify-center animate-spin">
                    <DynamicIcon name="m-spin" size={20} />
                </div>
                <span class="text-[calc(12px*var(--text-scale))] font-semibold">{t('ticket.loadingDetail')}</span>
            </div>
        {:else if $selectedTicket}
            <div class="flex flex-col gap-6 text-left">
                <!-- Header Info -->
                <div class="flex flex-col gap-3 border-b border-[var(--glass-border)] pb-5">
                    <div class="flex items-center justify-between gap-2">
                        <span class="text-[calc(12px*var(--text-scale))] font-black text-[var(--accent)] font-mono tracking-wider bg-[var(--accent-dim)] px-2.5 py-1 rounded-lg">
                            {$selectedTicket.id}
                        </span>
                        {#if $selectedTicket.createdAt}
                            <span class="text-[calc(11px*var(--text-scale))] font-semibold text-[var(--text-dim)]">
                                Dilaporkan pada {$selectedTicket.createdAt}
                            </span>
                        {/if}
                    </div>

                    <h2 class="text-[calc(20px*var(--text-scale))] font-black tracking-tight text-[var(--text-main)] m-0 leading-snug">
                        {$selectedTicket.title}
                    </h2>

                    <div class="flex items-center gap-2 mt-1">
                        <Badge
                            variant={$selectedTicket.priority.toUpperCase() === "HIGH" || $selectedTicket.priority.toUpperCase() === "CRITICAL"
                                ? "danger"
                                : $selectedTicket.priority.toUpperCase() === "MEDIUM"
                                  ? "warning"
                                  : "info"}
                        >
                            Prioritas: {$selectedTicket.priority}
                        </Badge>
                        <Badge
                            variant={$selectedTicket.status.toUpperCase() === "RESOLVED"
                                ? "success"
                                : $selectedTicket.status.toUpperCase() === "IN_PROGRESS" || $selectedTicket.status.toUpperCase() === "IN PROGRESS"
                                  ? "warning"
                                  : "info"}
                        >
                            Status: {$selectedTicket.status}
                        </Badge>
                    </div>
                </div>

                <!-- Content Body -->
                <div class="flex flex-col gap-5">
                    <div>
                        <h4 class="text-[calc(11px*var(--text-scale))] font-extrabold text-[var(--text-dim)] uppercase tracking-wider m-0 mb-2">
                            Deskripsi Laporan
                        </h4>
                        <p class="text-[calc(12px*var(--text-scale))] leading-relaxed text-[var(--text-main)] whitespace-pre-wrap m-0 p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)] font-sans">
                            {$selectedTicket.description || t('ticket.noDetail')}
                        </p>
                    </div>

                    {#if $selectedTicket.createdBy}
                        <div class="flex items-center justify-between text-[calc(12px*var(--text-scale))] p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                            <span class="text-[var(--text-dim)] font-medium">{t('ticket.reporter')}</span>
                            <span class="font-extrabold text-[var(--text-main)]">{$selectedTicket.createdBy}</span>
                        </div>
                    {/if}
                </div>

                <!-- Action Buttons -->
                <div class="flex items-center justify-between gap-3 pt-3 border-t border-[var(--glass-border)] mt-2">
                    <Button variant="danger" size="md" onclick={handleDelete} class="flex items-center gap-1.5">
                        <Trash2 size="14" />
                        {t('ticket.deleteTicket')}
                    </Button>

                    <div class="flex items-center gap-2">
                        <Button variant="ghost" size="md" onclick={() => ticketStore.closeDetailModal()}>
                            {t('ticket.close')}
                        </Button>
                        <Button variant="primary" size="md" onclick={handleEdit} class="flex items-center gap-1.5">
                            <Pencil size="14" />
                            {t('ticket.editTicket')}
                        </Button>
                    </div>
                </div>
            </div>
        {/if}
    {/snippet}
</Modal>
