<script lang="ts">
    import Button from "$lib/components/atoms/Button.svelte";
    import Select from "$lib/components/atoms/Select.svelte";
    import Alert from "$lib/components/atoms/Alert.svelte";
    import { Upload, FileText, Loader2 } from "@lucide/svelte";
    import { FormStatus } from "@shared/type/response.type";
    import { t } from "$lib/utils/i18n";
    import { uiState } from "$lib/stores/ui.svelte";
    import { uploadFile, syncTicketAttachments } from "../services/ticket-repository.service";
    import type { TicketAttachment } from "../types/ticket.type";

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

    // Upload state (edit only)
    let attachments = $state<TicketAttachment[]>($editingTicket?.attachments ?? []);
    let uploading = $state(false);
    let uploadError = $state("");

    async function handleFileChange(e: Event) {
        const input = e.target as HTMLInputElement;
        const files = input.files;
        if (!files || files.length === 0) return;
        const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
        const ticketId = $editingTicket?.id;
        if (!ticketId) {
            uploadError = "Simpan ticket terlebih dahulu, lalu tambahkan lampiran.";
            return;
        }
        uploading = true;
        uploadError = "";
        try {
            for (const file of Array.from(files)) {
                const base64 = await readFileAsBase64(file);
                const asset = await uploadFile(serverUrl, {
                    fileBase64: base64,
                    fileName: file.name,
                    mimeType: file.type || "application/octet-stream",
                });
                const existingIds = attachments.map((a) => a.id);
                const updated = await syncTicketAttachments(serverUrl, ticketId, [...existingIds, asset.id]);
                attachments = updated.attachments ?? attachments;
            }
        } catch (e: any) {
            uploadError = e?.message || "Gagal mengunggah lampiran.";
        } finally {
            uploading = false;
            input.value = "";
        }
    }

    function readFileAsBase64(file: File): Promise<string> {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
            reader.onerror = () => reject(new Error("Gagal membaca berkas."));
            reader.readAsDataURL(file);
        });
    }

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

        <!-- Lampiran -->
        <div class="flex flex-col gap-2">
            <label class="text-xs font-bold text-[var(--text-main)] flex items-center gap-1.5">
                <Upload size="13" />
                Lampiran
            </label>

            {#if $editingTicket}
                <input
                    type="file"
                    multiple
                    accept="*/*"
                    disabled={uploading || $formLoading}
                    onchange={handleFileChange}
                    class="w-full text-[12px] text-[var(--text-dim)] file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-[var(--accent)] file:text-white file:text-[12px] file:font-bold file:cursor-pointer disabled:opacity-60"
                />
                {#if uploading}
                    <span class="flex items-center gap-2 text-[11px] text-[var(--text-dim)]">
                        <Loader2 size="13" class="animate-spin" />
                        Mengunggah...
                    </span>
                {/if}
                {#if uploadError}
                    <span class="text-[11px] font-medium text-red-500">{uploadError}</span>
                {/if}
                {#if attachments.length > 0}
                    <ul class="flex flex-col gap-1.5 m-0 p-0 list-none">
                        {#each attachments as att}
                            <li class="flex items-center gap-2 text-[12px] text-[var(--text-main)]">
                                <FileText size="13" class="text-[var(--accent)] shrink-0" />
                                <span class="truncate">{att.name}</span>
                            </li>
                        {/each}
                    </ul>
                {/if}
            {:else}
                <p class="text-[11px] text-[var(--text-dim)] m-0">
                    Simpan ticket terlebih dahulu untuk menambahkan lampiran.
                </p>
            {/if}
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
