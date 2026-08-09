<script lang="ts">
    import { uiState } from "$lib/stores/ui.svelte";
    import { fade, scale } from "svelte/transition";
    import { tabsState } from "$lib/stores/tabs.svelte";
    import { t } from "$lib/utils/i18n";

    let isBusy = $state(false);
    let lastError = $state("");

    let notificationBackend = $state<"tauri" | "web" | "unsupported">("unsupported");
    let notificationPermission = $state<"unknown" | "granted" | "denied" | "unsupported">("unknown");
    let micPermission = $state<"unknown" | "granted" | "denied" | "unsupported">("unknown");

    async function refreshStatuses() {
        if (typeof window === "undefined") return;

        if (notificationBackend === "unsupported") {
            try {
                await import("@tauri-apps/plugin-notification");
                notificationBackend = "tauri";
            } catch {
                notificationBackend = "web";
            }
        }

        if (notificationBackend === "tauri") {
            try {
                const mod = await import("@tauri-apps/plugin-notification");
                const granted = await mod.isPermissionGranted();
                notificationPermission = granted ? "granted" : "unknown";
            } catch {
                notificationPermission = "unsupported";
            }
        } else if ("Notification" in window) {
            notificationPermission = Notification.permission === "default" ? "unknown" : Notification.permission;
        } else {
            notificationPermission = "unsupported";
            notificationBackend = "unsupported";
        }

        if (!navigator.mediaDevices?.getUserMedia) {
            micPermission = "unsupported";
        } else {
            micPermission = "unknown";
        }
    }

    $effect(() => {
        if (!uiState.showPermissionGate) return;
        refreshStatuses();
    });

    function openPreferences() {
        tabsState.openTab("settings", "Preferences", "/settings", "m-gear");
    }

    async function allowNotifications() {
        lastError = "";
        isBusy = true;
        try {
            await refreshStatuses();

            if (notificationBackend === "tauri") {
                const mod = await import("@tauri-apps/plugin-notification");
                const granted = await mod.isPermissionGranted();
                if (granted) {
                    uiState.setNotificationPermissionDecision(true);
                    notificationPermission = "granted";
                    return;
                }
                const res = await mod.requestPermission();
                uiState.setNotificationPermissionDecision(!!res);
                notificationPermission = res ? "granted" : "unknown";
                return;
            }

            if (!("Notification" in window)) {
                uiState.setNotificationPermissionDecision(false);
                notificationPermission = "unsupported";
                return;
            }
            if (Notification.permission === "granted") {
                uiState.setNotificationPermissionDecision(true);
                notificationPermission = "granted";
                return;
            }
            if (Notification.permission === "denied") {
                uiState.setNotificationPermissionDecision(false);
                notificationPermission = "denied";
                return;
            }
            const res = await Notification.requestPermission();
            notificationPermission = res === "default" ? "unknown" : res;
            uiState.setNotificationPermissionDecision(res === "granted");
        } catch (e) {
            lastError = e instanceof Error ? e.message : String(e);
            uiState.setNotificationPermissionDecision(false);
        } finally {
            isBusy = false;
            uiState.closePermissionGateIfDone();
        }
    }

    function denyNotifications() {
        uiState.setNotificationPermissionDecision(false);
        uiState.closePermissionGateIfDone();
    }

    async function allowMicrophone() {
        lastError = "";
        isBusy = true;
        try {
            if (!navigator.mediaDevices?.getUserMedia) {
                uiState.setMicrophonePermissionDecision(false);
                micPermission = "unsupported";
                return;
            }
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            for (const t of stream.getTracks()) t.stop();
            uiState.setMicrophonePermissionDecision(true);
            micPermission = "granted";
        } catch (e) {
            micPermission = "denied";
            uiState.setMicrophonePermissionDecision(false);
        } finally {
            isBusy = false;
            uiState.closePermissionGateIfDone();
        }
    }

    function denyMicrophone() {
        uiState.setMicrophonePermissionDecision(false);
        uiState.closePermissionGateIfDone();
    }
</script>

{#if uiState.showPermissionGate}
    <div class="gate-backdrop" in:fade out:fade>
        <div class="gate-modal" in:scale={{ start: 0.96 }} out:scale={{ start: 0.98 }}>
            <div class="gate-header">
                <div class="title-block">
                    <h3>{t('permissions.title') || 'Permissions Required'}</h3>
                    <p>{t('permissions.requiredDesc') || 'Allow or deny the following requests. You can change these later in Preferences.'}</p>
                </div>
                <button class="pref-link" onclick={openPreferences}>{t('sidebar.preferences')}</button>
            </div>

            <div class="gate-body">
                <div class="perm-row">
                    <div class="perm-left">
                        <div class="perm-title">{t('permissions.microphone')}</div>
                        <div class="perm-desc">{t('permissions.microphoneDesc')}</div>
                        <div class="perm-meta">
                            <span class="pill {micPermission}">{t('permissions.status')} {micPermission}</span>
                            <span class="pill decision">
                                {t('permissions.decisionLabel')}: {uiState.microphonePermissionDecision === null ? "pending" : uiState.microphonePermissionDecision ? "allow" : "deny"}
                            </span>
                        </div>
                    </div>
                    <div class="perm-actions">
                        <button class="btn" onclick={denyMicrophone} disabled={isBusy || uiState.microphonePermissionDecision !== null}>{t('permissions.deny') || 'Deny'}</button>
                        <button class="btn primary" onclick={allowMicrophone} disabled={isBusy || uiState.microphonePermissionDecision !== null}>{t('permissions.allow') || 'Allow'}</button>
                    </div>
                </div>

                <div class="perm-row">
                    <div class="perm-left">
                        <div class="perm-title">{t('permissions.notifications')}</div>
                        <div class="perm-desc">{t('permissions.notificationsDesc')}</div>
                        <div class="perm-meta">
                            <span class="pill {notificationPermission}">{t('permissions.status')} {notificationPermission}</span>
                            <span class="pill decision">
                                {t('permissions.decisionLabel')}: {uiState.notificationPermissionDecision === null ? "pending" : uiState.notificationPermissionDecision ? "allow" : "deny"}
                            </span>
                        </div>
                    </div>
                    <div class="perm-actions">
                        <button class="btn" onclick={denyNotifications} disabled={isBusy || uiState.notificationPermissionDecision !== null}>{t('permissions.deny') || 'Deny'}</button>
                        <button class="btn primary" onclick={allowNotifications} disabled={isBusy || uiState.notificationPermissionDecision !== null}>{t('permissions.allow') || 'Allow'}</button>
                    </div>
                </div>

                {#if lastError}
                    <div class="error-box">{lastError}</div>
                {/if}
            </div>
        </div>
    </div>
{/if}

<style>
    .gate-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.5);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        z-index: 999999;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
    }

    .gate-modal {
        width: min(720px, 92vw);
        background: var(--bg-window);
        border: 1px solid var(--glass-border);
        border-radius: var(--radius-floating);
        box-shadow: var(--glass-shadow);
        overflow: hidden;
    }

    .gate-header {
        padding: 20px 20px;
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
        border-bottom: 1px solid var(--glass-border);
    }

    .title-block {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
    }

    h3 {
        font-size: calc(16px*var(--text-scale));
        font-weight: 850;
        color: var(--text-main);
    }

    p {
        font-size: calc(12px*var(--text-scale));
        font-weight: 650;
        color: var(--text-dim);
        line-height: 1.4;
    }

    .pref-link {
        padding: 8px 12px;
        border-radius: 12px;
        border: 1px solid var(--glass-border);
        background: transparent;
        color: var(--text-main);
        font-size: calc(12px*var(--text-scale));
        font-weight: 800;
        transition: var(--transition);
        white-space: nowrap;
    }
    .pref-link:hover {
        transform: translateY(-1px);
        border-color: rgba(0, 122, 255, 0.35);
        background: rgba(0, 122, 255, 0.08);
    }

    .gate-body {
        padding: 18px 18px;
        display: flex;
        flex-direction: column;
        gap: 12px;
    }

    .perm-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding: 14px;
        border-radius: 14px;
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
    }

    .perm-left {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
        flex: 1;
    }

    .perm-title {
        font-size: calc(13px*var(--text-scale));
        font-weight: 900;
        color: var(--text-main);
    }

    .perm-desc {
        font-size: calc(12px*var(--text-scale));
        font-weight: 650;
        color: var(--text-dim);
    }

    .perm-meta {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
    }

    .pill {
        font-size: calc(11px*var(--text-scale));
        font-weight: 800;
        padding: 4px 8px;
        border-radius: 9999px;
        border: 1px solid var(--glass-border);
        color: var(--text-main);
        background: rgba(255, 255, 255, 0.06);
    }

    .pill.granted { border-color: color-mix(in srgb, var(--color-success) 40%, transparent); background: color-mix(in srgb, var(--color-success) 12%, transparent); }
    .pill.denied { border-color: color-mix(in srgb, var(--color-danger) 35%, transparent); background: color-mix(in srgb, var(--color-danger) 10%, transparent); }
    .pill.unsupported { opacity: 0.7; }

    .perm-actions {
        display: flex;
        gap: 8px;
        flex-shrink: 0;
    }

    .btn {
        padding: 10px 12px;
        border-radius: 12px;
        background: transparent;
        border: 1px solid var(--glass-border);
        color: var(--text-main);
        font-size: calc(12px*var(--text-scale));
        font-weight: 900;
        transition: var(--transition);
    }

    .btn:hover { transform: translateY(-1px); }
    .btn:disabled { opacity: 0.45; cursor: not-allowed; transform: none; }
    .btn.primary { background: var(--accent); border-color: var(--accent); color: white; }

    .error-box {
        padding: 12px;
        border-radius: 14px;
        background: color-mix(in srgb, var(--color-danger) 8%, transparent);
        border: 1px solid color-mix(in srgb, var(--color-danger) 18%, transparent);
        color: var(--text-main);
        font-size: calc(12px*var(--text-scale));
        font-weight: 700;
        white-space: pre-wrap;
        line-height: 1.5;
    }
</style>
