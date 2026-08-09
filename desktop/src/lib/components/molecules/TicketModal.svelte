<script lang="ts">
    import Modal from "$lib/components/atoms/Modal.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import Alert from "$lib/components/atoms/Alert.svelte";
    import Select from "$lib/components/atoms/Select.svelte";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import { FormStatus } from "@shared/type/response.type";
    import { t } from "$lib/utils/i18n";

    interface Props {
        ticketStore: ReturnType<
            typeof import("../../../features/operations/ticket/read/stores/ticket.stores").createTicketStore
        >;
        ticketFormStore: ReturnType<
            typeof import("../../../shared/stores/ticket-form.stores").createTicketFormStore
        >;
        mode?: "create" | "edit";
    }

    let { ticketStore, ticketFormStore, mode = "create" }: Props = $props();

    let isEdit = $derived(mode === "edit");
    let showModal = $derived(ticketStore.showModal);
    let editingTicket = $derived(ticketFormStore.editingTicket);
    let isOpen = $derived(
        $showModal && (isEdit ? Boolean($editingTicket) : !$editingTicket),
    );
    let formLoading = $derived(ticketFormStore.isLoading);
    let status = $derived(ticketFormStore.status);
    let message = $derived(ticketFormStore.message);
    let data = $derived(ticketFormStore.data);

    async function handleSubmit(e: SubmitEvent) {
        e.preventDefault();
        const success = await ticketFormStore.submitForm();
        if (success) {
            setTimeout(() => {
                ticketStore.closeModal();
            }, 400);
        }
    }
</script>

<Modal
    open={isOpen}
    title={isEdit && $editingTicket ? `Edit Ticket - ${$editingTicket.id}` : "Buat Ticket Support Baru"}
    onClose={() => ticketStore.closeModal()}
    maxWidth="640px"
    panelPadding="24px"
>
    {#snippet children()}
        <form onsubmit={handleSubmit} class="flex flex-col gap-4 text-left">
            <p class="text-[calc(12px*var(--text-scale))] text-[var(--text-dim)] font-medium m-0 -mt-1">
                Silakan isi detail laporan kendala operasional serta fasilitas kantor Anda.
            </p>

            {#if $status === FormStatus.error && $message}
                <Alert type="error" message={$message} visible={true} />
            {:else if $status === FormStatus.success && $message}
                <Alert type="success" message={$message} visible={true} />
            {/if}

            <div class="flex flex-col gap-4">
                <!-- Judul Laporan -->
                <div class="flex flex-col gap-1.5">
                    <label for="ticket-title" class="text-[calc(12px*var(--text-scale))] font-bold text-[var(--text-main)] flex items-center gap-1">
                        Judul Laporan <span class="text-red-500">*</span>
                    </label>
                    <input
                        id="ticket-title"
                        type="text"
                        placeholder="Contoh: AC Mati, Kursi Patah, Wifi Lambat..."
                        value={$data.title}
                        oninput={(e: Event) => ($data.title = (e.target as HTMLInputElement).value)}
                        disabled={$formLoading}
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[calc(13px*var(--text-scale))] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                    />
                </div>

                <!-- Deskripsi Kendala -->
                <div class="flex flex-col gap-1.5">
                    <label for="ticket-desc" class="text-[calc(12px*var(--text-scale))] font-bold text-[var(--text-main)]">
                        Deskripsi Kendala
                    </label>
                    <textarea
                        id="ticket-desc"
                        rows="4"
                        placeholder="Deskripsikan detail kendala operasional yang Anda temukan..."
                        value={$data.description}
                        oninput={(e: Event) => ($data.description = (e.target as HTMLTextAreaElement).value)}
                        disabled={$formLoading}
                        class="w-full rounded-xl border-[1.5px] border-[var(--glass-border)] bg-[var(--bg-card)] p-3 text-[calc(12px*var(--text-scale))] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60 resize-none font-sans"
                    ></textarea>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <!-- Prioritas -->
                    <Select id="priority" label="Prioritas (Kosongkan untuk Otomatis)" bind:value={$data.priority}>
                        <option value={undefined}>Otomatis (Cluster Analysis)</option>
                        <option value="LOW">{t('ticket.low')}</option>
                        <option value="MEDIUM">{t('ticket.medium')}</option>
                        <option value="HIGH">{t('ticket.high')}</option>
                        <option value="CRITICAL">{t('ticket.critical')}</option>
                    </Select>

                    <!-- Status -->
                    <Select id="status" label="Status" bind:value={$data.status}>
                        <option value="OPEN">{t('ticket.open')}</option>
                        <option value="IN_PROGRESS">{t('ticket.inProgress')}</option>
                        <option value="RESOLVED">{t('ticket.resolved')}</option>
                        <option value="CLOSED">{t('ticket.closed')}</option>
                    </Select>
                </div>
            </div>

            <div class="flex items-center justify-end gap-3 pt-3 border-t border-[var(--glass-border)] mt-2">
                <Button variant="ghost" size="md" onclick={() => ticketStore.closeModal()} disabled={$formLoading}>
                    {t('common.cancel')}
                </Button>
                <Button variant="primary" size="md" type="submit" disabled={!$data.title.trim() || $formLoading} class="min-w-[120px]">
                    {#if $formLoading}
                        <span class="flex items-center gap-2">
                            <span class="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin"></span>
                            {t('common.saving')}
                        </span>
                    {:else}
                        {t('ticket.saveReport')}
                    {/if}
                </Button>
            </div>
        </form>
    {/snippet}
</Modal>
