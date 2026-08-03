<script lang="ts">
    import Modal from "$lib/components/atoms/Modal.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import Alert from "$lib/components/atoms/Alert.svelte";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import { createBannerFormStore } from "../stores/banner-management-form.stores";
    import { createBannerManagementStore } from "../stores/banner-management.stores";
    import { FormStatus } from "@shared/type/response.type";

    const mainStore = createBannerManagementStore();
    const { showModal, selectedBanner } = mainStore;

    const formStore = createBannerFormStore(mainStore);
    const { data, status, message, isLoading } = formStore;

    let autoDismissTimer: ReturnType<typeof setTimeout> | undefined;

    $effect(() => {
        if ($message) {
            clearTimeout(autoDismissTimer);
            autoDismissTimer = setTimeout(() => formStore.dismissAlert(), 5000);
        }
        return () => clearTimeout(autoDismissTimer);
    });

    $effect(() => {
        if ($showModal) {
            if ($selectedBanner) {
                formStore.startEdit($selectedBanner);
            } else {
                formStore.startCreate();
            }
        }
    });

    async function handleSubmit(e: SubmitEvent) {
        e.preventDefault();
        await formStore.submitForm();
    }
</script>

<Modal
    open={$showModal}
    title={$selectedBanner ? "Edit Banner" : "Tambah Banner Baru"}
    subtitle="Kelola pengumuman dan informasi yang ditampilkan ke perangkat."
    onClose={() => mainStore.closeModal()}
    maxWidth="680px"
    panelPadding="24px"
>
    {#snippet children()}
        <form onsubmit={handleSubmit} class="flex flex-col gap-4 text-left">
            {#if $message}
                <Alert
                    type={$status === FormStatus.error
                        ? "error"
                        : $status === FormStatus.success
                          ? "success"
                          : "info"}
                    message={$message}
                    visible={true}
                    onclose={() => formStore.dismissAlert()}
                />
            {/if}

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <!-- Judul -->
                <div class="flex flex-col gap-1.5 sm:col-span-2">
                    <label
                        for="banner-title"
                        class="text-xs font-bold text-[var(--text-main)] flex items-center gap-1"
                    >
                        Judul Banner <span class="text-red-500">*</span>
                    </label>
                    <input
                        id="banner-title"
                        type="text"
                        placeholder="Contoh: Pemeliharaan Terjadwal"
                        value={$data.title}
                        oninput={(e: Event) =>
                            formStore.updateField(
                                "title",
                                (e.target as HTMLInputElement).value,
                            )}
                        disabled={$isLoading}
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[13px] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                    />
                    {#if $data.errors?.title}
                        <span class="text-[11px] font-medium text-red-500"
                            >{$data.errors.title}</span
                        >
                    {/if}
                </div>

                <!-- Konten -->
                <div class="flex flex-col gap-1.5 sm:col-span-2">
                    <label
                        for="banner-content"
                        class="text-xs font-bold text-[var(--text-main)]"
                    >
                        Konten Banner <span class="text-red-500">*</span>
                    </label>
                    <textarea
                        id="banner-content"
                        rows="3"
                        placeholder="Tulis isi pengumuman..."
                        value={$data.content}
                        oninput={(e: Event) =>
                            formStore.updateField(
                                "content",
                                (e.target as HTMLTextAreaElement).value,
                            )}
                        disabled={$isLoading}
                        class="w-full rounded-xl border-[1.5px] border-[var(--glass-border)] bg-[var(--bg-card)] p-3 text-xs font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60 resize-none"></textarea>
                    {#if $data.errors?.content}
                        <span class="text-[11px] font-medium text-red-500"
                            >{$data.errors.content}</span
                        >
                    {/if}
                </div>

                <!-- Tanggal Mulai -->
                <div class="flex flex-col gap-1.5">
                    <label
                        for="banner-start"
                        class="text-xs font-bold text-[var(--text-main)]"
                    >
                        Tanggal Mulai
                    </label>
                    <input
                        id="banner-start"
                        type="datetime-local"
                        value={$data.startAt ? $data.startAt.slice(0, 16) : ""}
                        oninput={(e: Event) =>
                            formStore.updateField(
                                "startAt",
                                (e.target as HTMLInputElement).value,
                            )}
                        disabled={$isLoading}
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[13px] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] disabled:opacity-60"
                    />
                </div>

                <!-- Tanggal Selesai -->
                <div class="flex flex-col gap-1.5">
                    <label
                        for="banner-end"
                        class="text-xs font-bold text-[var(--text-main)]"
                    >
                        Tanggal Selesai
                    </label>
                    <input
                        id="banner-end"
                        type="datetime-local"
                        value={$data.endAt ? $data.endAt.slice(0, 16) : ""}
                        oninput={(e: Event) =>
                            formStore.updateField(
                                "endAt",
                                (e.target as HTMLInputElement).value,
                            )}
                        disabled={$isLoading}
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[13px] font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] disabled:opacity-60"
                    />
                    {#if $data.errors?.endAt}
                        <span class="text-[11px] font-medium text-red-500"
                            >{$data.errors.endAt}</span
                        >
                    {/if}
                </div>

                <!-- Meta (JSON) -->
                <div class="flex flex-col gap-1.5 sm:col-span-2">
                    <label
                        for="banner-meta"
                        class="text-xs font-bold text-[var(--text-main)]"
                    >
                        Meta (JSON opsional)
                    </label>
                    <input
                        id="banner-meta"
                        type="text"
                        placeholder={'{"showOnce": true}'}
                        value={$data.meta}
                        oninput={(e: Event) =>
                            formStore.updateField(
                                "meta",
                                (e.target as HTMLInputElement).value,
                            )}
                        disabled={$isLoading}
                        class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-xl px-3.5 text-[13px] font-mono font-semibold text-[var(--text-main)] outline-none transition-all focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_var(--accent-dim)] disabled:opacity-60"
                    />
                    {#if $data.errors?.meta}
                        <span class="text-[11px] font-medium text-red-500"
                            >{$data.errors.meta}</span
                        >
                    {/if}
                </div>

                <!-- Aktif -->
                <div class="flex items-center gap-3 sm:col-span-2">
                    <input
                        id="banner-active"
                        type="checkbox"
                        checked={$data.isActive}
                        onchange={(e: Event) =>
                            formStore.updateField(
                                "isActive",
                                (e.target as HTMLInputElement).checked,
                            )}
                        disabled={$isLoading}
                        class="w-4 h-4 accent-[var(--accent)]"
                    />
                    <label
                        for="banner-active"
                        class="text-xs font-bold text-[var(--text-main)]"
                    >
                        Aktifkan banner ini
                    </label>
                </div>
            </div>

            <div
                class="flex items-center justify-end gap-3 pt-3 border-t border-[var(--glass-border)] mt-2"
            >
                <Button
                    variant="ghost"
                    size="md"
                    onclick={() => mainStore.closeModal()}
                    disabled={$isLoading}
                >
                    Batal
                </Button>
                <Button
                    variant="primary"
                    size="md"
                    type="submit"
                    disabled={$isLoading}
                    class="min-w-[120px]"
                >
                    {#if $isLoading}
                        <span class="flex items-center gap-2">
                            <span
                                class="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin"
                            ></span>
                            Menyimpan...
                        </span>
                    {:else}
                        Simpan Banner
                    {/if}
                </Button>
            </div>
        </form>
    {/snippet}
</Modal>
