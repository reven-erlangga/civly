<script lang="ts">
    import { ArrowLeft, Pencil, Trash2 } from "@lucide/svelte";
    import Badge from "$lib/components/atoms/Badge.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import TicketForm from "../components/TicketForm.svelte";
    import TicketHeader from "../components/TicketHeader.svelte";
    import TicketModalPage from "./TicketModalPage.svelte";

    interface Props {
        ticketStore: ReturnType<
            typeof import("../stores/ticket.stores").createTicketStore
        >;
        ticketFormStore: ReturnType<
            typeof import("../stores/ticket-form.stores").createTicketFormStore
        >;
    }

    let { ticketStore, ticketFormStore }: Props = $props();

    let selectedTicket = $derived(ticketStore.selectedTicket);
    let editingTicket = $derived(ticketFormStore.editingTicket);
    let isLoading = $derived(ticketStore.isLoading);
</script>

<div
    class="flex flex-col gap-5 max-w-[800px] w-full animate-up"
    style="animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;"
>
    <!-- Header Area using TicketHeader -->
    <TicketHeader>
        {#snippet left()}
            <Button variant="secondary" onclick={ticketStore.goBack}>
                <ArrowLeft size="14" />
                Kembali
            </Button>
        {/snippet}

        {#snippet right()}
            {#if $selectedTicket && !$editingTicket}
                <div class="flex gap-2.5">
                    <Button
                        variant="primary"
                        onclick={() => {
                            ticketFormStore.startEdit($selectedTicket!);
                            ticketStore.openEdit($selectedTicket!);
                        }}
                    >
                        <Pencil size="14" />
                        Edit Ticket
                    </Button>
                    <Button
                        variant="danger"
                        onclick={() => {
                            ticketStore.deleteTicket($selectedTicket!.id);
                            ticketStore.goBack();
                        }}
                    >
                        <Trash2 size="14" />
                        Hapus
                    </Button>
                </div>
            {/if}
        {/snippet}
    </TicketHeader>

    <!-- Main Content Card -->
    <div
        class="p-9 shadow-[0_16px_40px_rgba(0,0,0,0.2)] bg-[var(--bg-window)] backdrop-blur-[20px] border border-[var(--glass-border)] rounded-[var(--radius-floating)]"
    >
        {#if $isLoading}
            <div class="p-10 text-center text-[var(--text-dim)]">
                <p>Memuat data ticket...</p>
            </div>
        {:else if $editingTicket || !$selectedTicket}
            <!-- CREATE / EDIT FORM VIEW -->
            <TicketForm {ticketStore} {ticketFormStore} />
        {:else}
            <!-- READ-ONLY DETAIL VIEW -->
            <div class="flex flex-col gap-8">
                <div
                    class="flex flex-col gap-3 border-b border-[var(--glass-border)] pb-6"
                >
                    <div class="flex items-center gap-3">
                        <span
                            class="text-xs font-black text-[var(--text-dim)] font-mono tracking-wider"
                            >{$selectedTicket.id}</span
                        >
                        {#if $selectedTicket.createdAt}
                            <span class="text-xs text-[var(--text-dim)]"
                                >Dilaporkan pada {$selectedTicket.createdAt}</span
                            >
                        {/if}
                    </div>

                    <h2
                        class="text-2xl font-black tracking-tight text-[var(--text-main)] mt-1 mb-0 leading-snug"
                    >
                        {$selectedTicket.title}
                    </h2>

                    <div class="flex gap-2.5 mt-1">
                        <Badge
                            variant={$selectedTicket.priority.toUpperCase() ===
                            "HIGH"
                                ? "danger"
                                : $selectedTicket.priority.toUpperCase() ===
                                    "MEDIUM"
                                  ? "warning"
                                  : "info"}
                        >
                            Prioritas: {$selectedTicket.priority}
                        </Badge>
                        <Badge
                            variant={$selectedTicket.status.toUpperCase() ===
                            "RESOLVED"
                                ? "success"
                                : $selectedTicket.status.toUpperCase() ===
                                        "IN_PROGRESS" ||
                                    $selectedTicket.status.toUpperCase() ===
                                        "IN PROGRESS"
                                  ? "warning"
                                  : "info"}
                        >
                            Status: {$selectedTicket.status}
                        </Badge>
                    </div>
                </div>

                <div class="flex flex-col gap-6">
                    <div>
                        <h4
                            class="text-[11px] font-extrabold text-[var(--text-dim)] uppercase tracking-widest m-0 mb-2"
                        >
                            Deskripsi Laporan
                        </h4>
                        <p
                            class="text-[15px] leading-relaxed text-[var(--text-main)] whitespace-pre-wrap m-0"
                        >
                            {$selectedTicket.description ||
                                "Tidak ada deskripsi detail untuk ticket ini."}
                        </p>
                    </div>

                    {#if $selectedTicket.createdBy}
                        <div
                            class="border-t border-[var(--glass-border)] pt-6 flex flex-col gap-2"
                        >
                            <h4
                                class="text-[11px] font-extrabold text-[var(--text-dim)] uppercase tracking-widest m-0"
                            >
                                Informasi Pelapor
                            </h4>
                            <p
                                class="text-[13.5px] text-[var(--text-muted)] m-0"
                            >
                                Dibuat oleh: <strong
                                    >{$selectedTicket.createdBy}</strong
                                >
                            </p>
                        </div>
                    {/if}
                </div>
            </div>
        {/if}
    </div>
</div>

<TicketModalPage {ticketStore} {ticketFormStore} />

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
