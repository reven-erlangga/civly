<script lang="ts">
    import { onDestroy } from "svelte";
    import { fade } from "svelte/transition";
    import Modal from "$lib/components/atoms/Modal.svelte";
    import Heading from "$lib/components/atoms/Heading.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import UnorderedList from "$lib/components/atoms/UnorderedList.svelte";
    import { uiState } from "$lib/stores/ui.svelte";
    import Alert from "$lib/components/atoms/Alert.svelte";
    import { FormStatus } from "@shared/type/response.type";
    import ActivationKeyInput from "../components/ActivationKeyInput.svelte";
    import { createActivationStore } from "../stores/activation-form.stores";
    import { createModalManagementStore } from "../stores/modal-management.stores";
    import { heartbeatLicense } from "../services/activation-repository.service";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import { t } from "$lib/utils/i18n";

    const activationStore = createActivationStore();
    const { keys, isValidating, status, message, isReady } = activationStore;

    const modalStore = createModalManagementStore();

    let isCheckingHeartbeat = $state(false);
    let showReenterForm = $state(false);

    async function checkHeartbeatOnOpen() {
        if (!uiState.showActivation) return;
        isCheckingHeartbeat = true;
        try {
            const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
            const res = await heartbeatLicense(serverUrl, "heartbeat-check");
            if (res.success && (res.status === "active" || res.status === "SUCCESS" || res.status === "success")) {
                uiState.isActivated = true;
            } else if (res.status === "inactive" || res.status === "expired" || res.status === "revoked" || res.status === "suspended") {
                uiState.isActivated = false;
            }
        } catch {
            // retain existing status on error
        } finally {
            isCheckingHeartbeat = false;
        }
    }

    $effect(() => {
        if (uiState.showActivation) {
            showReenterForm = false;
            checkHeartbeatOnOpen();
        }
    });

    onDestroy(() => {
        modalStore.destroy();
    });
</script>

<Modal
    open={uiState.showActivation}
    title="Software Activation"
    onClose={() => modalStore.close()}
    maxWidth="800px"
    panelPadding="32px"
    showCloseButton={false}
>
    {#snippet children()}
        {#if isCheckingHeartbeat}
            <div class="flex flex-col items-center justify-center py-12 gap-3" transition:fade={{ duration: 150 }}>
                <div class="w-10 h-10 rounded-2xl bg-[var(--accent-dim)] text-[var(--accent)] flex items-center justify-center animate-spin">
                    <DynamicIcon name="m-spin" size={22} />
                </div>
                <p class="text-[calc(12px*var(--text-scale))] font-bold text-[var(--text-dim)] m-0">Memeriksa status aktivasi lisensi...</p>
            </div>
        {:else if uiState.isActivated && !showReenterForm}
            <div class="flex flex-col gap-6" transition:fade={{ duration: 150 }}>
                <div class="flex items-center gap-4 p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                    <div class="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center shrink-0">
                        <DynamicIcon name="m-check-circle" size={26} />
                    </div>
                    <div class="flex flex-col gap-0.5">
                        <h4 class="m-0 text-[calc(16px*var(--text-scale))] font-extrabold leading-tight text-emerald-700 dark:text-emerald-300">{t('activation.licenseActive')}</h4>
                        <p class="m-0 text-[calc(12px*var(--text-scale))] font-semibold opacity-90">Aplikasi terhubung dan terverifikasi secara resmi dengan server backend.</p>
                    </div>
                </div>

                <div class="flex flex-col gap-3 p-4.5 rounded-2xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                    <div class="flex items-center justify-between text-[calc(12px*var(--text-scale))] py-2 border-b border-[var(--glass-border)]">
                        <span class="text-[var(--text-dim)] font-medium">{t('activation.licenseStatus')}</span>
                        <span class="font-bold text-emerald-500 flex items-center gap-1.5">
                            <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> Aktif (Terverifikasi)
                        </span>
                    </div>
                    <div class="flex items-center justify-between text-[calc(12px*var(--text-scale))] py-2 border-b border-[var(--glass-border)]">
                        <span class="text-[var(--text-dim)] font-medium">{t('activation.featureType')}</span>
                        <span class="font-bold text-[var(--text-main)]">Akses Penuh (Full Access)</span>
                    </div>
                    <div class="flex items-center justify-between text-[calc(12px*var(--text-scale))] py-2 border-b border-[var(--glass-border)]">
                        <span class="text-[var(--text-dim)] font-medium">{t('activation.serverBackend')}</span>
                        <span class="font-bold text-[var(--text-main)] font-mono text-[calc(11px*var(--text-scale))]">{uiState.serverUrl || "http://127.0.0.1:8080/graphql"}</span>
                    </div>
                    <div class="flex items-center justify-between text-[calc(12px*var(--text-scale))] py-2 border-b border-[var(--glass-border)]">
                        <span class="text-[var(--text-dim)] font-medium">{t('activation.sessionToken')}</span>
                        <span class="font-bold text-emerald-600 dark:text-emerald-400">Valid & Terautentikasi</span>
                    </div>
                    <div class="flex items-center justify-between text-[calc(12px*var(--text-scale))] py-2">
                        <span class="text-[var(--text-dim)] font-medium">{t('activation.verificationMethod')}</span>
                        <span class="font-bold text-[var(--text-main)]">Device Fingerprint Binding (JWT)</span>
                    </div>
                </div>

                <div class="flex justify-between items-center gap-2.5 pt-2">
                    <Button variant="ghost" size="md" onclick={() => (showReenterForm = true)} class="text-[calc(12px*var(--text-scale))] text-[var(--text-dim)] hover:text-[var(--text-main)] flex items-center gap-1.5">
                        <DynamicIcon name="m-key" size={14} /> Ganti Key / Re-aktivasi
                    </Button>
                    <Button variant="primary" size="lg" onclick={() => modalStore.close()} class="h-10 px-6 rounded-xl">
                        Tutup
                    </Button>
                </div>
            </div>
        {:else}
            <div class="flex flex-col gap-6" transition:fade={{ duration: 150 }}>
                <Alert
                    message={$message}
                    type={$status === FormStatus.error ? "error" : "success"}
                    visible={($status === FormStatus.error || $status === FormStatus.success) && !!$message}
                    onclose={() => activationStore.reset()}
                />

                <div class="flex flex-col gap-2">
                    {#if uiState.isActivated && showReenterForm}
                        <button 
                            type="button" 
                            onclick={() => (showReenterForm = false)} 
                            class="self-start flex items-center gap-1.5 text-[calc(12px*var(--text-scale))] font-bold text-[var(--accent)] hover:underline border-none bg-transparent cursor-pointer p-0 mb-1"
                        >
                            <DynamicIcon name="m-arrow-left" size={14} /> Kembali ke Status Lisensi
                        </button>
                    {/if}
                    <p class="m-0 text-[calc(14px*var(--text-scale))] leading-relaxed text-[var(--text-main)]">
                        Masukkan license key 16 karakter Anda untuk mengaktifkan aplikasi secara resmi.
                    </p>
                </div>

                <div class="flex flex-col gap-3">
                    <ActivationKeyInput
                        keys={$keys}
                        disabled={$isValidating}
                        onChange={activationStore.setKeyAt}
                        onBackspace={activationStore.handleBackspace}
                        onPasteText={activationStore.handlePaste}
                    />
                </div>

                <div class="flex flex-col gap-3 p-4.5 rounded-2xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                    <Heading level={6} title={t('activation.featuresAfterActivation')} class="text-[calc(11px*var(--text-scale))] font-extrabold tracking-widest uppercase text-[var(--accent)]" />
                    <UnorderedList
                        items={[
                            t('activation.featureSync'),
                            t('activation.featureBackup')
                        ]}
                    />
                </div>

                <div class="flex justify-end gap-2.5">
                    <Button variant="ghost" size="lg" onclick={() => modalStore.close()}>
                        Tutup
                    </Button>
                    <Button
                        variant={$status === "success" ? "success" : "primary"}
                        size="lg"
                        onclick={() => modalStore.activate()}
                        disabled={$isValidating || !$isReady || $status === "success"}
                        class="h-10 px-4 rounded-xl {$isReady ? 'shadow-[0_8px_20px_rgba(10,132,255,0.18)] hover:-translate-y-0.5' : ''}"
                    >
                        {#if $isValidating}
                            Verifying...
                        {:else if $status === "success"}
                            Activated Successfully
                        {:else}
                            Activate System
                        {/if}
                    </Button>
                </div>
            </div>
        {/if}
    {/snippet}
</Modal>
