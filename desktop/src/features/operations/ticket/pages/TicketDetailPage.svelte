<script lang="ts">
    import { ArrowLeft, Pencil, Trash2, Paperclip, FileText, Download } from "@lucide/svelte";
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

    function openAttachment(url: string | undefined) {
        if (!url) return;
        import("@tauri-apps/plugin-opener").then(({ openUrl }) =>
            openUrl(url).catch(() => {
                window.open(url, "_blank");
            }),
        );
    }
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

                    {#if $selectedTicket.attachments && $selectedTicket.attachments.length > 0}
                        <div class="border-t border-[var(--glass-border)] pt-6 flex flex-col gap-3">
                            <h4
                                class="text-[11px] font-extrabold text-[var(--text-dim)] uppercase tracking-widest m-0 flex items-center gap-1.5"
                            >
                                <Paperclip size="13" />
                                Lampiran ({$selectedTicket.attachments.length})
                            </h4>
                            <ul class="flex flex-col gap-2 m-0 p-0 list-none">
                                {#each $selectedTicket.attachments as att}
                                    <li
                                        class="flex items-center gap-3 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]"
                                    >
                                        <span
                                            class="w-9 h-9 rounded-lg bg-[var(--accent-dim)] flex items-center justify-center text-[var(--accent)] shrink-0"
                                        >
                                            <FileText size="16" />
                                        </span>
                                        <div class="flex-1 min-w-0">
                                            <p class="text-[13px] font-bold text-[var(--text-main)] m-0 truncate">
                                                {att.name}
                                            </p>
                                            {#if att.fileSize}
                                                <p class="text-[11px] text-[var(--text-dim)] m-0">
                                                    {(att.fileSize / 1024).toFixed(1)} KB
                                                </p>
                                            {/if}
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onclick={() => openAttachment(att.filePath)}
                                            title="Buka lampiran"
                                        >
                                            <Download size="14" />
                                        </Button>
                                    </li>
                                {/each}
                            </ul>
                        </div>
                    {/if}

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
