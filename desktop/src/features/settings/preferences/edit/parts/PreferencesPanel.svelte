<script lang="ts">
    import { uiState } from "$lib/stores/ui.svelte";
    import { onMount } from "svelte";
    import { fade } from "svelte/transition";
    import { t, setLanguage } from "$lib/utils/i18n";
    import { Bell, BellRing, Send } from "@lucide/svelte";
    import UpdateChecker from "../../../../core/updater/update/Index.svelte";
    import {
        sendDesktopNotification,
        sendNotification,
    } from "../../../../notifications/shared/services/notification.service";
    import RulesPanel from "../../../../notifications/manage/parts/RulesPanel.svelte";

    let backend = $state<"tauri" | "web" | "unsupported">("unsupported");
    let permission = $state<NotificationPermission | "unsupported">(
        "unsupported",
    );
    let micStatus = $state<"unknown" | "granted" | "denied" | "unsupported">(
        "unknown",
    );
    let statusText = $state("");
    let pinStatus = $state("");
    let localServerUrl = $state(uiState.serverUrl);
    let serverStatus = $state("");
    const CLIENT_VERSION = "0.1.0";

    function saveServerUrl() {
        serverStatus = "";
        const trimmed = localServerUrl.trim();
        if (!trimmed) {
            serverStatus = "URL Server tidak boleh kosong.";
            return;
        }
        try {
            new URL(trimmed);
            uiState.saveServerConfig(trimmed);
            serverStatus = "URL Server berhasil disimpan.";
            setTimeout(() => (serverStatus = ""), 2500);
        } catch {
            serverStatus =
                "Format URL tidak valid. Contoh: https://api.civly.id";
        }
    }

    async function resolveNotificationBackend() {
        if (typeof window === "undefined") return;
        try {
            await import("@tauri-apps/plugin-notification");
            backend = "tauri";
            return;
        } catch {
            backend = "web";
        }
    }

    async function refreshStatuses() {
        if (typeof window === "undefined") return;

        if (backend === "tauri") {
            try {
                const mod = await import("@tauri-apps/plugin-notification");
                const granted = await mod.isPermissionGranted();
                permission = granted ? "granted" : "default";
            } catch {
                permission = "unsupported";
            }
        } else if (backend === "web") {
            if (!("Notification" in window)) {
                permission = "unsupported";
            } else {
                permission = Notification.permission;
            }
        } else {
            permission = "unsupported";
        }

        if (!navigator.mediaDevices?.getUserMedia) {
            micStatus = "unsupported";
        } else {
            micStatus = "unknown";
        }
    }

    onMount(async () => {
        localServerUrl = uiState.serverUrl;
        await resolveNotificationBackend();
        await refreshStatuses();
    });

    async function requestPermissionIfNeeded() {
        statusText = "";

        if (!uiState.notificationsEnabled) {
            statusText = "Aktifkan preferensi notifikasi dulu.";
            return false;
        }

        if (backend === "tauri") {
            try {
                const mod = await import("@tauri-apps/plugin-notification");
                const granted = await mod.isPermissionGranted();
                if (granted) {
                    permission = "granted";
                    return true;
                }
                const res = await mod.requestPermission();
                permission = res;
                uiState.setNotificationPermissionDecision(res === "granted");
                if (res !== "granted") {
                    statusText = "Izin notifikasi tidak diberikan.";
                }
                return res === "granted";
            } catch (e) {
                statusText = e instanceof Error ? e.message : String(e);
                permission = "unsupported";
                return false;
            }
        }

        if (!("Notification" in window)) {
            permission = "unsupported";
            statusText = "Notifikasi sistem tidak didukung di lingkungan ini.";
            return false;
        }
        if (Notification.permission === "granted") {
            permission = "granted";
            uiState.setNotificationPermissionDecision(true);
            return true;
        }
        if (Notification.permission === "denied") {
            permission = "denied";
            uiState.setNotificationPermissionDecision(false);
            statusText =
                "Izin notifikasi ditolak. Aktifkan izin notifikasi dari Pengaturan Sistem (macOS / Windows).";
            return false;
        }
        const res = await Notification.requestPermission();
        permission = res;
        uiState.setNotificationPermissionDecision(res === "granted");
        if (res !== "granted") {
            statusText = "Izin notifikasi tidak diberikan.";
            return false;
        }
        return true;
    }

    async function requestMicrophonePermission() {
        statusText = "";
        if (!navigator.mediaDevices?.getUserMedia) {
            micStatus = "unsupported";
            statusText =
                "Microphone permission tidak didukung di lingkungan ini.";
            uiState.setMicrophonePermissionDecision(false);
            return false;
        }
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: true,
            });
            for (const t of stream.getTracks()) t.stop();
            micStatus = "granted";
            uiState.setMicrophonePermissionDecision(true);
            return true;
        } catch {
            micStatus = "denied";
            uiState.setMicrophonePermissionDecision(false);
            statusText = "Izin microphone tidak diberikan.";
            return false;
        }
    }

    function clearAllPinnedFiles() {
        uiState.clearPinnedFiles();
        pinStatus = "Semua file pin dibersihkan.";
    }

    async function testNotification() {
        statusText = "";
        if (!uiState.notificationsEnabled) {
            statusText = t('preferences.enableNotifications');
            return;
        }
        const ok = await sendDesktopNotification(
            "Civly — Test Notification",
            "If you see this, desktop notifications are working on this device.",
        );
        if (ok) {
            permission = "granted";
            statusText =
                "Desktop notification sent. Check the notification center on macOS / Windows.";
        } else {
            permission = "denied";
            statusText =
                "Could not send a desktop notification. Check permission in System Settings > Notifications > Civly.";
        }
    }

    async function demoReminder() {
        statusText = "";
        if (!uiState.notificationsEnabled) {
            statusText = t('preferences.enableNotifications');
            return;
        }
        await sendNotification({
            type: "task-reminder",
            title: "Task Reminder",
            body: "Demo: this is what a task reminder looks like.",
        });
        statusText = "Demo notification created (check the notification center).";
    }
</script>

<div class="settings-wrapper animate-up">
    <!-- Header -->
    <div class="settings-header">
        <h2>{t('preferences.title')}</h2>
        <p>
            {t('preferences.subtitle')}
        </p>
    </div>

    <!-- 2-Column Sidebar-less Layout -->
    <div class="settings-grid {uiState.layout === 'full' ? 'grid-3' : 'grid-2'}">
        <!-- Column 1: Config, Personalization & Update -->
        <div class="settings-col">
            <!-- Server Configuration -->
            <div class="setting-card glass-card">
                <div class="card-header">
                    <div class="title-desc">
                        <span class="label">{t('preferences.serverConfig')}</span>
                        <span class="desc">{t('preferences.serverConfigDesc')}</span
                        >
                    </div>
                </div>
                <div class="input-action-row">
                    <input
                        type="text"
                        class="settings-input"
                        placeholder={t('preferences.serverUrl')}
                        bind:value={localServerUrl}
                    />
                    <button class="primary-btn" onclick={saveServerUrl}
                        >{t('preferences.save')}</button
                    >
                </div>
                {#if serverStatus}
                    <div
                        class="status-msg {serverStatus.includes('berhasil')
                            ? 'success'
                            : 'error'}"
                    >
                        {serverStatus}
                    </div>
                {/if}
            </div>

            <!-- Personalization -->
            <div class="setting-card glass-card">
                <div class="card-header mb-12">
                    <div class="title-desc">
                        <span class="label">{t('preferences.personalization')}</span>
                        <span class="desc">{t('preferences.personalizationDesc')}</span
                        >
                    </div>
                </div>

                <!-- Font Size -->
                <div class="sub-setting-row">
                    <div class="sub-label">
                        <span>{t('preferences.fontSize')}</span>
                        <span class="sub-desc">{t('preferences.fontSizeDesc')}</span
                        >
                    </div>
                    <div class="tab-options">
                        <button
                            class="tab-option"
                            class:active={uiState.fontSize === "small"}
                            onclick={() => uiState.setFontSize("small")}
                            >{t('preferences.small')}</button
                        >
                        <button
                            class="tab-option"
                            class:active={uiState.fontSize === "medium"}
                            onclick={() => uiState.setFontSize("medium")}
                            >{t('preferences.medium')}</button
                        >
                        <button
                            class="tab-option"
                            class:active={uiState.fontSize === "large"}
                            onclick={() => uiState.setFontSize("large")}
                            >{t('preferences.large')}</button
                        >
                    </div>
                </div>

                <!-- Layout -->
                <div class="sub-setting-row" style="flex-direction: column; gap: 12px;">
                    <div class="sub-label">
                        <span>{t('preferences.layout')}</span>
                        <span class="sub-desc">{t('preferences.layoutDesc')}</span>
                    </div>
                    <div class="grid grid-cols-4 gap-3 w-full">
                        {#each [
                            { id: "left" as const, label: t('preferences.left') },
                            { id: "center" as const, label: t('preferences.center') },
                            { id: "right" as const, label: t('preferences.right') },
                            { id: "full" as const, label: t('preferences.full') },
                        ] as opt}
                            <button
                                class="flex flex-col items-center gap-2 p-3 rounded-[14px] border-2 transition-all cursor-pointer bg-(--bg-card)"
                                class:border-(--accent)!={uiState.layout === opt.id}
                                class:border-(--glass-border)!={uiState.layout !== opt.id}
                                onclick={() => uiState.setLayout(opt.id)}
                            >
                                <div class="w-full h-[52px] rounded-[8px] bg-(--glass-border) relative overflow-hidden flex">
                                    <div
                                        class="h-full bg-(--accent)/30 rounded-[4px] transition-all"
                                        class:w-[55%]={opt.id !== "full"}
                                        class:w-full={opt.id === "full"}
                                        class:ml-0={opt.id === "left" || opt.id === "full"}
                                        class:mx-auto={opt.id === "center"}
                                        class:ml-auto={opt.id === "right"}
                                    ></div>
                                </div>
                                <span class="text-[calc(11px*var(--text-scale))] font-extrabold text-(--text-main)">{opt.label}</span>
                            </button>
                        {/each}
                    </div>
                </div>
                <div class="sub-setting-row">
                    <div class="sub-label">
                        <span>{t('preferences.language')}</span>
                        <span class="sub-desc">{t('preferences.languageDesc')}</span
                        >
                    </div>
                    <div class="tab-options">
                        <button
                            class="tab-option"
                            class:active={uiState.language === "id"}
                            onclick={() => { uiState.setLanguage("id"); setLanguage("id"); }}
                            >{t('preferences.indonesia')}</button
                        >
                        <button
                            class="tab-option"
                            class:active={uiState.language === "en"}
                            onclick={() => { uiState.setLanguage("en"); setLanguage("en"); }}
                            >{t('preferences.english')}</button
                        >
                    </div>
                </div>
            </div>
            {#if uiState.layout !== 'full'}
                <!-- App Update -->
                <div class="setting-card glass-card">
                    <div class="card-header header-chart-flex">
                        <div class="title-desc">
                            <span class="label">{t('preferences.update')}</span>
                            <span class="desc"
                                >{t('preferences.clientVersion')}: <strong>v{CLIENT_VERSION}</strong>.
                                {t('preferences.checkPatch')}</span
                            >
                        </div>
                        <UpdateChecker inline />
                    </div>
                </div>
            {/if}
        </div>

        <!-- Column 2: Security & Permissions -->
        <div class="settings-col">
            <!-- Izin & Keamanan Berkas -->
            <div class="setting-card glass-card">
                <div class="card-header mb-12">
                    <div class="title-desc">
                        <span class="label">{t('preferences.security')}</span>
                        <span class="desc">{t('preferences.securityDesc')}</span
                        >
                    </div>
                </div>

                <!-- PIN Protection -->
                <div class="sub-setting-row align-center">
                    <div class="sub-label">
                        <span>{t('preferences.pinProtection')}</span>
                        <span class="sub-desc">{t('preferences.pinProtectionDesc')}</span
                        >
                    </div>
                    <label class="switch">
                        <input
                            type="checkbox"
                            checked={uiState.filePinEnabled}
                            onchange={(e) =>
                                uiState.setFilePinEnabled(
                                    (e.currentTarget as HTMLInputElement)
                                        .checked,
                                )}
                        />
                        <span class="slider"></span>
                    </label>
                </div>
                {#if uiState.filePinEnabled}
                    <div class="pinned-files-status">
                        <span
                            >{t('preferences.protectedFiles')}: <strong
                                >{Object.keys(uiState.pinnedFilePins)
                                    .length}</strong
                            ></span
                        >
                        <button
                            class="btn danger-link"
                            onclick={clearAllPinnedFiles}
                            disabled={!Object.keys(uiState.pinnedFilePins)
                                .length}
                        >
                            {t('preferences.clearAllPins')}
                        </button>
                    </div>
                {/if}
                {#if pinStatus}
                    <div class="status-msg success">{pinStatus}</div>
                {/if}

                <!-- Push Notifications -->
                <div class="sub-setting-row align-center">
                    <div class="sub-label">
                        <span>{t('preferences.pushNotifications')}</span>
                        <span class="sub-desc">{t('preferences.pushNotificationsDesc')}</span
                        >
                    </div>
                    <label class="switch">
                        <input
                            type="checkbox"
                            checked={uiState.notificationsEnabled}
                            onchange={(e) =>
                                uiState.setNotificationsEnabled(
                                    (e.currentTarget as HTMLInputElement)
                                        .checked,
                                )}
                        />
                        <span class="slider"></span>
                    </label>
                </div>
                {#if uiState.notificationsEnabled}
                    <div class="permission-meta-actions">
                        <div class="meta-item">
                            <span
                                >{t('preferences.permission')}: <strong
                                    >{permission === "granted"
                                        ? t('preferences.granted')
                                        : t('preferences.notGranted')}</strong
                                ></span
                            >
                            <span>{t('preferences.backend')}: <strong>{backend}</strong></span>
                        </div>
                        <div class="action-buttons-group">
                            <button
                                class="mini-btn"
                                onclick={requestPermissionIfNeeded}
                                >{t('preferences.requestPermission')}</button
                            >
                            <button
                                class="primary-btn-xs"
                                onclick={testNotification}
                                ><Send size="12" />{t('preferences.testNotification')}</button
                            >
                            <button
                                class="mini-btn"
                                onclick={demoReminder}
                                ><Bell size="12" /> Demo Task Reminder</button
                            >
                        </div>
                    </div>
                {/if}

                <!-- Microphone Permission -->
                <div class="sub-setting-row align-center">
                    <div class="sub-label">
                        <span>{t('preferences.microphone')}</span>
                        <span class="sub-desc">{t('preferences.microphoneDesc')}</span
                        >
                    </div>
                    <div class="action-box">
                        <span
                            class="status-badge"
                            class:granted={micStatus === "granted"}
                            >{micStatus === "granted"
                                ? t('preferences.enabled')
                                : t('preferences.disabled')}</span
                        >
                        <button
                            class="mini-btn"
                            onclick={requestMicrophonePermission}
                            >{t('preferences.requestPermission')}</button
                        >
                    </div>
                </div>
                {#if statusText}
                    <div class="status-msg error">{statusText}</div>
                {/if}
            </div>

            <!-- Notification Rules -->
            <div class="setting-card glass-card">
                <div class="card-header mb-12">
                    <div class="title-desc">
                        <span class="label"><BellRing size="15" /> Notification Rules</span>
                        <span class="desc">Choose which notification types are delivered as desktop (macOS / Windows) alerts.</span>
                    </div>
                </div>
                <RulesPanel />
            </div>

            {#if uiState.layout !== 'full'}
                <!-- Advanced Resets -->
                <div class="setting-card glass-card">
                    <div class="card-header mb-12">
                        <div class="title-desc">
                        <span class="label">{t('preferences.resetAdvanced')}</span>
                        <span class="desc">{t('preferences.resetAdvancedDesc')}</span
                            >
                        </div>
                    </div>

                    <div class="reset-item">
                        <div class="sub-label">                                <span>{t('preferences.resetSystemPerms')}</span>
                            <span class="sub-desc">{t('preferences.resetSystemPermsDesc')}</span
                            >
                        </div>
                        <button
                            class="mini-btn"
                            onclick={() => {
                                uiState.resetPermissionDecisions();
                                refreshStatuses();
                            }}>{t('preferences.resetPermissions')}</button
                        >
                    </div>

                    <div class="reset-item mt-12">
                        <div class="sub-label">                                <span>{t('preferences.resetServer')}</span>
                            <span class="sub-desc">{t('preferences.resetServerDesc')}</span
                            >
                        </div>
                        <button
                            class="mini-btn danger"
                            onclick={() => {
                                uiState.resetServerConfig();
                                localServerUrl = "";
                            }}>{t('preferences.resetServerBtn')}</button
                        >
                    </div>
                </div>
            {/if}
        </div>

        {#if uiState.layout === 'full'}
            <!-- Column 3: Updates & Advanced Resets -->
            <div class="settings-col">
                <!-- App Update -->
                <div class="setting-card glass-card">
                    <div class="card-header header-chart-flex">
                        <div class="title-desc">
                            <span class="label">{t('preferences.update')}</span>
                            <span class="desc"
                                >{t('preferences.clientVersion')}: <strong>v{CLIENT_VERSION}</strong>.
                                {t('preferences.checkPatch')}</span
                            >
                        </div>
                        <UpdateChecker inline />
                    </div>
                </div>

                <!-- Advanced Resets -->
                <div class="setting-card glass-card">
                    <div class="card-header mb-12">
                        <div class="title-desc">
                        <span class="label">{t('preferences.resetAdvanced')}</span>
                        <span class="desc">{t('preferences.resetAdvancedDesc')}</span
                            >
                        </div>
                    </div>

                    <div class="reset-item">
                        <div class="sub-label">                                <span>{t('preferences.resetSystemPerms')}</span>
                            <span class="sub-desc">{t('preferences.resetSystemPermsDesc')}</span
                            >
                        </div>
                        <button
                            class="mini-btn"
                            onclick={() => {
                                uiState.resetPermissionDecisions();
                                refreshStatuses();
                            }}>{t('preferences.resetPermissions')}</button
                        >
                    </div>

                    <div class="reset-item mt-12">
                        <div class="sub-label">                                <span>{t('preferences.resetServer')}</span>
                            <span class="sub-desc">{t('preferences.resetServerDesc')}</span
                            >
                        </div>
                        <button
                            class="mini-btn danger"
                            onclick={() => {
                                uiState.resetServerConfig();
                                localServerUrl = "";
                            }}>{t('preferences.resetServerBtn')}</button
                        >
                    </div>
                </div>
            </div>
        {/if}
    </div>
</div>

<style>
    .settings-wrapper {
        padding: 8px 0;
        width: 100%;
        max-width: 100%;
        display: flex;
        flex-direction: column;
        gap: 28px;
        /* Grid collapses with the content column, not the window size */
        container-type: inline-size;
    }

    .settings-header {
        display: flex;
        flex-direction: column;
        gap: 6px;
    }

    .settings-header h2 {
        font-size: calc(24px*var(--text-scale));
        font-weight: 900;
        color: var(--text-main);
        letter-spacing: -0.02em;
    }

    .settings-header p {
        font-size: calc(13px*var(--text-scale));
        color: var(--text-dim);
    }

    /* Grid Layout */
    .settings-grid {
        display: grid;
        gap: 20px;
        align-items: start;
        width: 100%;
        min-width: 0;
    }

    .settings-grid.grid-3 {
        grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    .settings-grid.grid-2 {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    /* Collapse based on the content column, not the window size */
    @container (max-width: 1150px) {
        .settings-grid.grid-3 {
            grid-template-columns: repeat(2, minmax(0, 1fr));
        }
    }
    @container (max-width: 720px) {
        .settings-grid.grid-3,
        .settings-grid.grid-2 {
            grid-template-columns: 1fr;
        }
    }

    .settings-col {
        display: flex;
        flex-direction: column;
        gap: 20px;
        min-width: 0;
    }

    /* Cards */
    .setting-card {
        padding: 22px;
        border-radius: var(--radius-floating);
        display: flex;
        flex-direction: column;
        gap: 16px;
    }

    .card-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
    }

    .header-chart-flex {
        align-items: center;
    }

    .mb-12 {
        margin-bottom: 12px;
    }

    .title-desc {
        display: flex;
        flex-direction: column;
        gap: 4px;
    }

    .label {
        font-size: calc(14.5px*var(--text-scale));
        font-weight: 850;
        color: var(--text-main);
    }

    .desc {
        font-size: calc(12px*var(--text-scale));
        color: var(--text-dim);
        line-height: 1.4;
    }

    /* Inputs & Rows */
    .input-action-row {
        display: flex;
        gap: 12px;
        align-items: center;
        flex-wrap: wrap;
        min-width: 0;
    }

    .settings-input {
        flex: 1;
        min-width: 0;
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
        border-radius: 10px;
        padding: 10px 14px;
        font-size: calc(13px*var(--text-scale));
        color: var(--text-main);
        outline: none;
        transition: all 0.2s;
    }

    .settings-input:focus {
        border-color: var(--accent);
        box-shadow: 0 0 0 2px var(--accent-dim);
    }

    .setting-card {
        min-width: 0;
    }

    .sub-setting-row {
        display: flex;
        justify-content: space-between;
        padding: 12px 0;
        border-top: 1px solid rgba(255, 255, 255, 0.04);
        gap: 16px;
    }

    .sub-setting-row.align-center {
        align-items: center;
    }

    .sub-label {
        display: flex;
        flex-direction: column;
        gap: 2px;
    }

    .sub-label span:first-child {
        font-size: calc(13px*var(--text-scale));
        font-weight: 800;
        color: var(--text-main);
    }

    .sub-desc {
        font-size: calc(11.5px*var(--text-scale));
        color: var(--text-dim);
        line-height: 1.3;
    }

    /* Buttons */
    .primary-btn {
        padding: 10px 16px;
        border-radius: 10px;
        background: var(--accent);
        color: #fff;
        font-weight: 850;
        font-size: calc(12px*var(--text-scale));
        border: 1px solid var(--accent);
        transition: var(--transition);
        white-space: nowrap;
        cursor: pointer;
    }

    .primary-btn:hover {
        opacity: 0.9;
        transform: translateY(-1px);
    }

    .primary-btn-xs {
        padding: 6px 12px;
        border-radius: 8px;
        background: var(--accent);
        color: #fff;
        font-weight: 800;
        font-size: calc(11px*var(--text-scale));
        border: 1px solid var(--accent);
        transition: var(--transition);
        white-space: nowrap;
        cursor: pointer;
    }

    .primary-btn-xs:hover {
        opacity: 0.9;
    }

    .mini-btn {
        padding: 8px 12px;
        border-radius: 10px;
        border: 1px solid var(--glass-border);
        background: transparent;
        color: var(--text-main);
        font-size: calc(12px*var(--text-scale));
        font-weight: 850;
        cursor: pointer;
        transition: all 0.2s;
        white-space: nowrap;
    }

    .mini-btn:hover {
        background: var(--bg-card);
        border-color: var(--accent);
    }

    .mini-btn.danger {
        color: var(--color-danger);
        border-color: color-mix(in srgb, var(--color-danger) 20%, transparent);
    }

    .mini-btn.danger:hover {
        background: color-mix(in srgb, var(--color-danger) 8%, transparent);
        border-color: var(--color-danger);
    }

    .btn.danger-link {
        background: transparent;
        border: none;
        color: var(--color-danger);
        font-size: calc(11.5px*var(--text-scale));
        font-weight: 750;
        text-decoration: underline;
        cursor: pointer;
        padding: 0;
    }

    /* Option tabs */
    .tab-options {
        display: flex;
        background: var(--bg-card);
        padding: 3px;
        border-radius: 8px;
        border: 1px solid var(--glass-border);
    }

    .tab-option {
        padding: 6px 12px;
        border-radius: 6px;
        font-size: calc(11.5px*var(--text-scale));
        font-weight: 750;
        color: var(--text-dim);
        background: transparent;
        transition: all 0.2s;
        border: none;
        cursor: pointer;
    }

    .tab-option:hover {
        color: var(--text-main);
    }

    .tab-option.active {
        background: var(--accent);
        color: white;
    }

    /* Switches */
    .switch {
        position: relative;
        display: inline-block;
        width: 42px;
        height: 24px;
        flex-shrink: 0;
    }

    .switch input {
        opacity: 0;
        width: 0;
        height: 0;
    }

    .slider {
        position: absolute;
        cursor: pointer;
        inset: 0;
        background: rgba(255, 255, 255, 0.1);
        border: 1px solid var(--glass-border);
        transition: var(--transition);
        border-radius: 999px;
    }

    .slider:before {
        position: absolute;
        content: "";
        height: 18px;
        width: 18px;
        left: 2px;
        bottom: 2px;
        background: white;
        transition: var(--transition);
        border-radius: 50%;
    }

    input:checked + .slider {
        background: var(--accent);
        border-color: var(--accent);
    }

    input:checked + .slider:before {
        transform: translateX(18px);
    }

    /* Statuses & Info */
    .status-msg {
        padding: 10px 14px;
        border-radius: 10px;
        font-size: calc(12px*var(--text-scale));
        font-weight: 800;
        line-height: 1.4;
    }

    .status-msg.success {
        background: color-mix(in srgb, var(--color-success) 8%, transparent);
        border: 1px solid color-mix(in srgb, var(--color-success) 18%, transparent);
        color: var(--color-success);
    }

    .status-msg.error {
        background: color-mix(in srgb, var(--color-danger) 8%, transparent);
        border: 1px solid color-mix(in srgb, var(--color-danger) 18%, transparent);
        color: var(--color-danger);
    }

    .pinned-files-status {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
        padding-top: 10px;
        border-top: 1px solid rgba(255, 255, 255, 0.04);
        font-size: calc(12px*var(--text-scale));
    }

    .permission-meta-actions {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 10px;
        padding-top: 12px;
        border-top: 1px solid rgba(255, 255, 255, 0.04);
    }

    .meta-item {
        display: flex;
        flex-direction: column;
        gap: 2px;
        font-size: calc(11px*var(--text-scale));
        color: var(--text-dim);
    }

    .action-buttons-group {
        display: flex;
        gap: 8px;
        align-items: center;
        flex-wrap: wrap;
    }

    .action-box {
        display: flex;
        align-items: center;
        gap: 12px;
    }

    .status-badge {
        font-size: calc(11px*var(--text-scale));
        font-weight: 800;
        padding: 4px 8px;
        border-radius: 6px;
        background: rgba(255, 255, 255, 0.06);
        color: var(--text-dim);
    }

    .status-badge.granted {
        background: rgba(48, 209, 88, 0.12);
        color: var(--color-success);
    }

    /* Resets */
    .reset-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 16px;
        padding: 12px 0;
        border-top: 1px solid rgba(255, 255, 255, 0.04);
    }

    .mt-12 {
        margin-top: 12px;
    }

    /* Animations */
    .animate-up {
        animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }

    @keyframes slideUp {
        from {
            opacity: 0;
            transform: translateY(10px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
</style>
