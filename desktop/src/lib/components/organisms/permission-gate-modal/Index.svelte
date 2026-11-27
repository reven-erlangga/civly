<script lang="ts">
    import { uiState } from "$lib/stores/ui/ui.svelte";
    import { fade, scale } from "svelte/transition";
    import { t } from "$lib/utils/i18n";
    import { panels, buttons } from "$lib/guidelines";
    import { themeState } from "@features/core/theme/stores/theme.svelte";
    import { PermissionGateStore } from "./permission-gate.store.svelte";

    const store = new PermissionGateStore();

    /**
     * Called once both permission decisions are recorded. The boot sequence in
     * `routes/+layout.svelte` waits for this before revealing the main shell,
     * so the gate is never stacked on top of the dashboard.
     */
    let { onDone = () => {} }: { onDone?: () => void } = $props();

    /** True once neither permission is pending any more. */
    const isSettled = $derived(
        uiState.notificationPermissionDecision !== null &&
            uiState.microphonePermissionDecision !== null
    );

    $effect(() => {
        if (!uiState.showPermissionGate) return;
        store.refreshStatuses();
    });

    // Notify the boot sequence as soon as both decisions exist.
    $effect(() => {
        if (uiState.showPermissionGate && isSettled) onDone();
    });
</script>

{#if uiState.showPermissionGate}
    <div class={panels.gateBackdrop} data-theme={themeState.theme} in:fade out:fade>
        <div class="{panels.gateModal} w-[min(720px,92vw)]" in:scale={{ start: 0.96 }} out:scale={{ start: 0.98 }}>
            <div class={panels.gateHeader}>
                <div class={panels.titleBlock}>
                    <h3 class="m-0 text-[calc(16px*var(--text-scale))] font-[850] text-(--text-main)">{t('permissions.title') || 'Permissions Required'}</h3>
                    <p class="m-0 text-[calc(12px*var(--text-scale))] font-[650] text-(--text-dim) leading-normal">{t('permissions.requiredDesc') || 'Allow or deny the following requests. You can change these later in Preferences.'}</p>
                </div>
                <button class={panels.prefLink} onclick={() => store.openPreferences()}>{t('sidebar.preferences')}</button>
            </div>

            <div class={panels.gateBody}>
                <div class={panels.permRow}>
                    <div class={panels.permLeft}>
                        <div class="text-[calc(13px*var(--text-scale))] font-black text-(--text-main)">{t('permissions.microphone')}</div>
                        <div class="text-[calc(12px*var(--text-scale))] font-[650] text-(--text-dim)">{t('permissions.microphoneDesc')}</div>
                        <div class="flex gap-2 flex-wrap">
                            <span class="{panels.pill} {store.micPermission}">{t('permissions.status')} {store.micPermission}</span>
                            <span class="{panels.pill} text-(--accent) border-[rgba(138,180,248,0.3)]">
                                {t('permissions.decisionLabel')}: {uiState.microphonePermissionDecision === null ? "pending" : uiState.microphonePermissionDecision ? "allow" : "deny"}
                            </span>
                        </div>
                    </div>
                    <div class={panels.permActions}>
                        <button class={buttons.gateBtn} onclick={() => store.denyMicrophone()} disabled={store.isBusy || uiState.microphonePermissionDecision !== null}>{t('permissions.deny') || 'Deny'}</button>
                        <button class={buttons.gateBtnPrimary} onclick={() => store.allowMicrophone()} disabled={store.isBusy || uiState.microphonePermissionDecision !== null}>{t('permissions.allow') || 'Allow'}</button>
                    </div>
                </div>

                <div class={panels.permRow}>
                    <div class={panels.permLeft}>
                        <div class="text-[calc(13px*var(--text-scale))] font-black text-(--text-main)">{t('permissions.notifications')}</div>
                        <div class="text-[calc(12px*var(--text-scale))] font-[650] text-(--text-dim)">{t('permissions.notificationsDesc')}</div>
                        <div class="flex gap-2 flex-wrap">
                            <span class="{panels.pill} {store.notificationPermission}">{t('permissions.status')} {store.notificationPermission}</span>
                            <span class="{panels.pill} text-(--accent) border-[rgba(138,180,248,0.3)]">
                                {t('permissions.decisionLabel')}: {uiState.notificationPermissionDecision === null ? "pending" : uiState.notificationPermissionDecision ? "allow" : "deny"}
                            </span>
                        </div>
                    </div>
                    <div class={panels.permActions}>
                        <button class={buttons.gateBtn} onclick={() => store.denyNotifications()} disabled={store.isBusy || uiState.notificationPermissionDecision !== null}>{t('permissions.deny') || 'Deny'}</button>
                        <button class={buttons.gateBtnPrimary} onclick={() => store.allowNotifications()} disabled={store.isBusy || uiState.notificationPermissionDecision !== null}>{t('permissions.allow') || 'Allow'}</button>
                    </div>
                </div>

                {#if store.lastError}
                    <div class={panels.errorBox}>{store.lastError}</div>
                {/if}
            </div>
        </div>
    </div>
{/if}
