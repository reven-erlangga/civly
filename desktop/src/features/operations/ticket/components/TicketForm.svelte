<script lang="ts">
    import Button from "$lib/components/atoms/Button.svelte";
    import Select from "$lib/components/atoms/Select.svelte";
    import Alert from "$lib/components/atoms/Alert.svelte";
    import { FormStatus } from "@shared/type/response.type";
    import { t } from "$lib/utils/i18n";

    interface Props {
        ticketStore: ReturnType<
            typeof import("../stores/ticket.stores").createTicketStore
        >;
        ticketFormStore: ReturnType<
            typeof import("../stores/ticket-form.stores").createTicketFormStore
        >;
    }

    let { ticketStore, ticketFormStore }: Props = $props();

    let editingTicket = $derived(ticketFormStore.editingTicket);
    let formLoading = $derived(ticketFormStore.isLoading);
    let status = $derived(ticketFormStore.status);
    let message = $derived(ticketFormStore.message);
    let data = $derived(ticketFormStore.data);

    async function handleSubmit(e: SubmitEvent) {
        e.preventDefault();
        await ticketFormStore.submitForm();
    }
</script>

<form onsubmit={handleSubmit} class="flex flex-col gap-5 text-left">
    <div class="flex flex-col gap-1">
        <h2 class="text-xl font-black tracking-tight text-[var(--text-main)] m-0">
            {$editingTicket ? `Edit Ticket - ${$editingTicket.id}` : "Buat Ticket Baru"}
        </h2>
        <p class="text-xs text-[var(--text-dim)] font-medium m-0">
            Silakan isi detail laporan kendala operasional serta fasilitas kantor Anda.
        </p>
    </div>

    {#if $status === FormStatus.error && $message}
        <Alert type="error" message={$message} visible={true} />
    {:else if $status === FormStatus.success && $message}
        <Alert type="success" message={$message} visible={true} />
    {/if}

    <div class="flex flex-col gap-4">
        <!-- Judul Laporan -->
        <div class="flex flex-col gap-1.5">
            <label for="title" class="text-xs font-bold text-[var(--text-main)] flex items-center gap-1">
                Judul Laporan <span class="text-red-500">*</span>
            </label>
            <input
                type="text"
                id="title"
                placeholder={t('ticket.formTitlePlaceholder')}
                value={$data.title}
                oninput={(e: Event) => ($data.title = (e.target as HTMLInputElement).value)}
                disabled={$formLoading}
                class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[13px] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
            />
        </div>

        <!-- Deskripsi Kendala -->
        <div class="flex flex-col gap-1.5">
            <label for="description" class="text-xs font-bold text-[var(--text-main)]">
                Deskripsi Kendala
            </label>
            <textarea
                id="description"
                rows="4"
                placeholder={t('ticket.formDescPlaceholder')}
                value={$data.description}
                oninput={(e: Event) => ($data.description = (e.target as HTMLTextAreaElement).value)}
                disabled={$formLoading}
                class="w-full rounded-xl border-[1.5px] border-[var(--glass-border)] bg-[var(--bg-card)] p-3 text-xs font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60 resize-none font-sans"
            ></textarea>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select id="priority" label="Prioritas (Kosongkan untuk Otomatis)" bind:value={$data.priority}>
                <option value={undefined}>Otomatis (Cluster Analysis)</option>
                <option value="LOW">{t('ticket.low')}</option>
                <option value="MEDIUM">{t('ticket.medium')}</option>
                <option value="HIGH">{t('ticket.high')}</option>
                <option value="CRITICAL">{t('ticket.critical')}</option>
            </Select>

            <Select id="status" label="Status" bind:value={$data.status}>
                <option value="OPEN">{t('ticket.open')}</option>
                <option value="IN_PROGRESS">{t('ticket.inProgress')}</option>
                <option value="RESOLVED">{t('ticket.resolved')}</option>
                <option value="CLOSED">{t('ticket.closed')}</option>
            </Select>
        </div>
    </div>

    <div class="flex justify-end gap-3 border-t border-[var(--glass-border)] pt-4 mt-2">
        <Button variant="ghost" size="md" onclick={ticketStore.goBack} disabled={$formLoading}>
            Batal
        </Button>
        <Button
            variant="primary"
            size="md"
            type="submit"
            disabled={!$data.title.trim() || $formLoading}
            class="min-w-[120px]"
        >
            {#if $formLoading}
                <span class="flex items-center gap-2">
                    <span class="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin"></span>
                    Menyimpan...
                </span>
            {:else}
                Simpan Laporan
            {/if}
        </Button>
    </div>
</form>
