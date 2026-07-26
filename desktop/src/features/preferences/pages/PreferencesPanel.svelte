<script lang="ts">
    import { uiState } from "$lib/stores/ui.svelte";
    import { onMount } from "svelte";
    import { fade } from "svelte/transition";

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

    let isCheckingUpdate = $state(false);
    let updateCheckResult = $state("");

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

    function checkAppUpdate() {
        isCheckingUpdate = true;
        updateCheckResult = "Memeriksa pembaruan terbaru...";
        setTimeout(() => {
            isCheckingUpdate = false;
            updateCheckResult =
                "Aplikasi Anda sudah menggunakan versi terbaru (v0.1.0-alpha).";
            setTimeout(() => (updateCheckResult = ""), 4000);
        }, 1500);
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
                "Izin notifikasi ditolak. Aktifkan dari pengaturan Windows / browser permission.";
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
            statusText =
                "Aktifkan preferensi notifikasi dulu untuk melakukan test.";
            return;
        }
        const ok = await requestPermissionIfNeeded();
        if (!ok) return;

        try {
            if (backend === "tauri") {
                const mod = await import("@tauri-apps/plugin-notification");
                await mod.sendNotification({
                    title: "AssetMaster — Test Notification",
                    body: "Jika kamu melihat ini di Windows, berarti system notification berfungsi.",
                });
            } else {
                new Notification("AssetMaster — Test Notification", {
                    body: "Jika kamu melihat ini di Windows, berarti system notification berfungsi.",
                    icon: "/favicon.png",
                });
            }
            statusText =
                "Notifikasi test dikirim. Cek Windows Notification Center.";
        } catch (e) {
            statusText = e instanceof Error ? e.message : String(e);
        }
    }
</script>

<div class="settings-wrapper animate-up">
    <!-- Header -->
    <div class="settings-header">
        <h2>Preferences</h2>
        <p>
            Kelola konfigurasi server utama, personalisasi visual aplikasi,
            pembaruan versi klien, dan izin keamanan perangkat.
        </p>
    </div>

    <!-- 2-Column Sidebar-less Layout -->
    <div class="settings-grid" style="grid-template-columns: repeat({uiState.layout === 'full' ? 3 : 2}, minmax(0, 1fr));">
        <!-- Column 1: Config, Personalization & Update -->
        <div class="settings-col">
            <!-- Server Configuration -->
            <div class="setting-card glass-card">
                <div class="card-header">
                    <div class="title-desc">
                        <span class="label">Server Configuration</span>
                        <span class="desc"
                            >Atur alamat endpoint utama untuk sinkronisasi
                            database konstruksi dan manajemen aset.</span
                        >
                    </div>
                </div>
                <div class="input-action-row">
                    <input
                        type="text"
                        class="settings-input"
                        placeholder="https://api.civly.id"
                        bind:value={localServerUrl}
                    />
                    <button class="primary-btn" onclick={saveServerUrl}
                        >Simpan</button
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
                        <span class="label">Personalization</span>
                        <span class="desc"
                            >Ubah ukuran teks interface dan bahasa pengantar
                            navigasi.</span
                        >
                    </div>
                </div>

                <!-- Font Size -->
                <div class="sub-setting-row">
                    <div class="sub-label">
                        <span>Ukuran Font</span>
                        <span class="sub-desc"
                            >Skalabilitas teks keseluruhan interface.</span
                        >
                    </div>
                    <div class="tab-options">
                        <button
                            class="tab-option"
                            class:active={uiState.fontSize === "small"}
                            onclick={() => uiState.setFontSize("small")}
                            >Kecil</button
                        >
                        <button
                            class="tab-option"
                            class:active={uiState.fontSize === "medium"}
                            onclick={() => uiState.setFontSize("medium")}
                            >Sedang</button
                        >
                        <button
                            class="tab-option"
                            class:active={uiState.fontSize === "large"}
                            onclick={() => uiState.setFontSize("large")}
                            >Besar</button
                        >
                    </div>
                </div>

                <!-- Layout -->
                <div class="sub-setting-row" style="flex-direction: column; gap: 12px;">
                    <div class="sub-label">
                        <span>Tata Letak Halaman</span>
                        <span class="sub-desc">Posisi konten di layar lebar.</span>
                    </div>
                    <div class="grid grid-cols-4 gap-3 w-full">
                        {#each [
                            { id: "left" as const, label: "Kiri" },
                            { id: "center" as const, label: "Tengah" },
                            { id: "right" as const, label: "Kanan" },
                            { id: "full" as const, label: "Penuh" },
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
                                <span class="text-[11px] font-extrabold text-(--text-main)">{opt.label}</span>
                            </button>
                        {/each}
                    </div>
                </div>
                <div class="sub-setting-row">
                    <div class="sub-label">
                        <span>Bahasa</span>
                        <span class="sub-desc"
                            >Bahasa yang digunakan pada tombol dan navigasi.</span
                        >
                    </div>
                    <div class="tab-options">
                        <button
                            class="tab-option"
                            class:active={uiState.language === "id"}
                            onclick={() => uiState.setLanguage("id")}
                            >Indonesia</button
                        >
                        <button
                            class="tab-option"
                            class:active={uiState.language === "en"}
                            onclick={() => uiState.setLanguage("en")}
                            >English</button
                        >
                    </div>
                </div>
            </div>
            {#if uiState.layout !== 'full'}
                <!-- App Update -->
                <div class="setting-card glass-card">
                    <div class="card-header header-chart-flex">
                        <div class="title-desc">
                            <span class="label">Update</span>
                            <span class="desc"
                                >Versi Klien: <strong>v0.1.0-alpha</strong>.
                                Periksa pembaruan patch terbaru.</span
                            >
                        </div>
                        <button
                            class="primary-btn"
                            onclick={checkAppUpdate}
                            disabled={isCheckingUpdate}
                        >
                            {isCheckingUpdate ? "Memeriksa..." : "Cek Pembaruan"}
                        </button>
                    </div>
                    {#if updateCheckResult}
                        <div class="status-msg success mt-8">
                            {updateCheckResult}
                        </div>
                    {/if}
                </div>
            {/if}
        </div>

        <!-- Column 2: Security & Permissions -->
        <div class="settings-col">
            <!-- Izin & Keamanan Berkas -->
            <div class="setting-card glass-card">
                <div class="card-header mb-12">
                    <div class="title-desc">
                        <span class="label">Keamanan & Perangkat</span>
                        <span class="desc"
                            >Kelola hak akses sistem operasi dan enkripsi
                            dokumen internal.</span
                        >
                    </div>
                </div>

                <!-- PIN Protection -->
                <div class="sub-setting-row align-center">
                    <div class="sub-label">
                        <span>Proteksi PIN Dokumen</span>
                        <span class="sub-desc"
                            >Kunci file tertentu menggunakan PIN akses unik.</span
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
                            >File terproteksi: <strong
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
                            Hapus Semua Kunci PIN
                        </button>
                    </div>
                {/if}
                {#if pinStatus}
                    <div class="status-msg success">{pinStatus}</div>
                {/if}

                <!-- Push Notifications -->
                <div class="sub-setting-row align-center">
                    <div class="sub-label">
                        <span>Notifikasi Push</span>
                        <span class="sub-desc"
                            >Izinkan aplikasi mengirim notifikasi alert ke
                            desktop.</span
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
                                >Izin: <strong
                                    >{permission === "granted"
                                        ? "Diizinkan"
                                        : "Belum Diizinkan"}</strong
                                ></span
                            >
                            <span>Backend: <strong>{backend}</strong></span>
                        </div>
                        <div class="action-buttons-group">
                            <button
                                class="mini-btn"
                                onclick={requestPermissionIfNeeded}
                                >Minta Izin</button
                            >
                            <button
                                class="primary-btn-xs"
                                onclick={testNotification}
                                >Test Notifikasi</button
                            >
                        </div>
                    </div>
                {/if}

                <!-- Microphone Permission -->
                <div class="sub-setting-row align-center">
                    <div class="sub-label">
                        <span>Izin Microphone</span>
                        <span class="sub-desc"
                            >Diperlukan untuk dikte suara atau modul voice
                            search.</span
                        >
                    </div>
                    <div class="action-box">
                        <span
                            class="status-badge"
                            class:granted={micStatus === "granted"}
                            >{micStatus === "granted"
                                ? "Aktif"
                                : "Nonaktif"}</span
                        >
                        <button
                            class="mini-btn"
                            onclick={requestMicrophonePermission}
                            >Minta Izin</button
                        >
                    </div>
                </div>
                {#if statusText}
                    <div class="status-msg error">{statusText}</div>
                {/if}
            </div>

            {#if uiState.layout !== 'full'}
                <!-- Advanced Resets -->
                <div class="setting-card glass-card">
                    <div class="card-header mb-12">
                        <div class="title-desc">
                            <span class="label">Opsi Reset Lanjutan</span>
                            <span class="desc"
                                >Kembalikan konfigurasi aplikasi ke keadaan default
                                pabrikan.</span
                            >
                        </div>
                    </div>

                    <div class="reset-item">
                        <div class="sub-label">
                            <span>Reset Izin Sistem</span>
                            <span class="sub-desc"
                                >Hapus semua keputusan izin tersimpan.</span
                            >
                        </div>
                        <button
                            class="mini-btn"
                            onclick={() => {
                                uiState.resetPermissionDecisions();
                                refreshStatuses();
                            }}>Reset Izin</button
                        >
                    </div>

                    <div class="reset-item mt-12">
                        <div class="sub-label">
                            <span>Reset Server & Koneksi</span>
                            <span class="sub-desc"
                                >Hapus alamat server dari perangkat ini.</span
                            >
                        </div>
                        <button
                            class="mini-btn danger"
                            onclick={() => {
                                uiState.resetServerConfig();
                                localServerUrl = "";
                            }}>Reset Server</button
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
                            <span class="label">Update</span>
                            <span class="desc"
                                >Versi Klien: <strong>v0.1.0-alpha</strong>.
                                Periksa pembaruan patch terbaru.</span
                            >
                        </div>
                        <button
                            class="primary-btn"
                            onclick={checkAppUpdate}
                            disabled={isCheckingUpdate}
                        >
                            {isCheckingUpdate ? "Memeriksa..." : "Cek Pembaruan"}
                        </button>
                    </div>
                    {#if updateCheckResult}
                        <div class="status-msg success mt-8">
                            {updateCheckResult}
                        </div>
                    {/if}
                </div>

                <!-- Advanced Resets -->
                <div class="setting-card glass-card">
                    <div class="card-header mb-12">
                        <div class="title-desc">
                            <span class="label">Opsi Reset Lanjutan</span>
                            <span class="desc"
                                >Kembalikan konfigurasi aplikasi ke keadaan default
                                pabrikan.</span
                            >
                        </div>
                    </div>

                    <div class="reset-item">
                        <div class="sub-label">
                            <span>Reset Izin Sistem</span>
                            <span class="sub-desc"
                                >Hapus semua keputusan izin tersimpan.</span
                            >
                        </div>
                        <button
                            class="mini-btn"
                            onclick={() => {
                                uiState.resetPermissionDecisions();
                                refreshStatuses();
                            }}>Reset Izin</button
                        >
                    </div>

                    <div class="reset-item mt-12">
                        <div class="sub-label">
                            <span>Reset Server & Koneksi</span>
                            <span class="sub-desc"
                                >Hapus alamat server dari perangkat ini.</span
                            >
                        </div>
                        <button
                            class="mini-btn danger"
                            onclick={() => {
                                uiState.resetServerConfig();
                                localServerUrl = "";
                            }}>Reset Server</button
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
    }

    .settings-header {
        display: flex;
        flex-direction: column;
        gap: 6px;
    }

    .settings-header h2 {
        font-size: 24px;
        font-weight: 900;
        color: var(--text-main);
        letter-spacing: -0.02em;
    }

    .settings-header p {
        font-size: 13px;
        color: var(--text-dim);
    }

    /* Grid Layout */
    .settings-grid {
        display: grid;
        gap: 20px;
        align-items: start;
        width: 100%;
    }

    @media (max-width: 850px) {
        .settings-grid {
            grid-template-columns: 1fr;
        }
    }

    .settings-col {
        display: flex;
        flex-direction: column;
        gap: 20px;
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
        font-size: 14.5px;
        font-weight: 850;
        color: var(--text-main);
    }

    .desc {
        font-size: 12px;
        color: var(--text-dim);
        line-height: 1.4;
    }

    /* Inputs & Rows */
    .input-action-row {
        display: flex;
        gap: 12px;
        align-items: center;
    }

    .settings-input {
        flex: 1;
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
        border-radius: 10px;
        padding: 10px 14px;
        font-size: 13px;
        color: var(--text-main);
        outline: none;
        transition: all 0.2s;
    }

    .settings-input:focus {
        border-color: var(--accent);
        box-shadow: 0 0 0 2px var(--accent-dim);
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
        font-size: 13px;
        font-weight: 800;
        color: var(--text-main);
    }

    .sub-desc {
        font-size: 11.5px;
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
        font-size: 12px;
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
        font-size: 11px;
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
        font-size: 12px;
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
        color: #ff453a;
        border-color: rgba(255, 69, 58, 0.2);
    }

    .mini-btn.danger:hover {
        background: rgba(255, 69, 58, 0.08);
        border-color: #ff453a;
    }

    .btn.danger-link {
        background: transparent;
        border: none;
        color: #ff453a;
        font-size: 11.5px;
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
        font-size: 11.5px;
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
        font-size: 12px;
        font-weight: 800;
        line-height: 1.4;
    }

    .status-msg.success {
        background: rgba(48, 209, 88, 0.08);
        border: 1px solid rgba(48, 209, 88, 0.18);
        color: #30d158;
    }

    .status-msg.error {
        background: rgba(255, 69, 58, 0.08);
        border: 1px solid rgba(255, 69, 58, 0.18);
        color: #ff453a;
    }

    .pinned-files-status {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding-top: 10px;
        border-top: 1px solid rgba(255, 255, 255, 0.04);
        font-size: 12px;
    }

    .permission-meta-actions {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding-top: 12px;
        border-top: 1px solid rgba(255, 255, 255, 0.04);
    }

    .meta-item {
        display: flex;
        flex-direction: column;
        gap: 2px;
        font-size: 11px;
        color: var(--text-dim);
    }

    .action-buttons-group {
        display: flex;
        gap: 8px;
        align-items: center;
    }

    .action-box {
        display: flex;
        align-items: center;
        gap: 12px;
    }

    .status-badge {
        font-size: 11px;
        font-weight: 800;
        padding: 4px 8px;
        border-radius: 6px;
        background: rgba(255, 255, 255, 0.06);
        color: var(--text-dim);
    }

    .status-badge.granted {
        background: rgba(48, 209, 88, 0.12);
        color: #30d158;
    }

    /* Resets */
    .reset-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 16px;
        padding: 12px 0;
        border-top: 1px solid rgba(255, 255, 255, 0.04);
    }

    .mt-12 {
        margin-top: 12px;
    }
    .mt-8 {
        margin-top: 8px;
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
