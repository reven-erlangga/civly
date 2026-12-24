<script lang="ts">
    import { uiState } from "$lib/stores/ui/ui.svelte";
    import { Lock, AlertTriangle, HelpCircle, Wifi, WifiOff, Monitor } from "@lucide/svelte";
    import { t } from "$lib/utils/i18n";
    import { onMount } from "svelte";
    import { formatGraphqlUrl } from "@shared/utils/sync.util";
    import { getApiKeyHeader } from "@shared/utils/sync/fingerprint.util";

    let backend = $state<"tauri" | "web" | "unsupported">("unsupported");
    let lastSynced = $state("Never");
    let clientVersion = $state("…");

    // Computer / Windows specs
    let computerDetails = $state({
        computer_name: "Web Client",
        username: "Anonymous User",
        os: "Windows",
        arch: "x64",
        cores: 4
    });

    // Latency stats (real measurements only — chart starts empty)
    let latencyHistory = $state<number[]>([]);
    let isTestingNetwork = $state(false);
    let networkTestResult = $state("");

    async function testNetworkConnection() {
        if (!uiState.serverUrl) {
            networkTestResult = t('systemStats.serverUrlNotSet');
            return;
        }
        isTestingNetwork = true;
        networkTestResult = t('systemStats.testing');
        const endpoint = formatGraphqlUrl(uiState.serverUrl);
        const samples: number[] = [];

        try {
            for (let i = 0; i < 4; i++) {
                const start = Date.now();
                const controller = new AbortController();
                const timer = setTimeout(() => controller.abort(), 3000);
                try {
                    // Real GraphQL round-trip against the configured server.
                    await fetch(endpoint, {
                        method: "POST",
                        headers: { "Content-Type": "application/json", ...getApiKeyHeader() },
                        body: JSON.stringify({ query: "{ __typename }" }),
                        signal: controller.signal,
                    });
                    samples.push(Date.now() - start);
                } catch {
                    throw new Error("request failed");
                } finally {
                    clearTimeout(timer);
                }
                // Keep last 8 entries in the chart
                latencyHistory = [...latencyHistory.slice(-7), samples[samples.length - 1]];
                await new Promise(r => setTimeout(r, 300));
            }
            const avg = Math.round(samples.reduce((a, b) => a + b, 0) / samples.length);
            networkTestResult = `Koneksi stabil. Latensi rata-rata: ${avg}ms`;
        } catch (e) {
            networkTestResult = t('systemStats.testFailed');
        } finally {
            isTestingNetwork = false;
        }
    }

    onMount(async () => {
        // Get last sync from localStorage
        const stored = localStorage.getItem("pref_last_synced");
        if (stored) lastSynced = stored;

        // Real app version from the Tauri runtime (fallback for web preview)
        try {
            const [
                { getVersion },
                { loadAppVersion, formatAppVersion },
            ] = await Promise.all([
                import("@tauri-apps/api/app"),
                import("$lib/utils/app-version"),
            ]);
            clientVersion = formatAppVersion(await getVersion().catch(() => loadAppVersion()));
        } catch {
            // keep fallback
        }

        // Fetch computer specs
        try {
            const { invoke } = await import("@tauri-apps/api/core");
            const details = await invoke<any>("get_computer_details");
            if (details) {
                computerDetails = details;
            }
            backend = "tauri";
        } catch (e) {
            // Web fallback
            computerDetails = {
                computer_name: "Web Client",
                username: "User",
                os: navigator.userAgent.includes("Windows") ? "Windows 11 / 10" : "macOS/Linux",
                arch: "x64",
                cores: navigator.hardwareConcurrency || 4
            };
            backend = "web";
        }
    });

    // Dynamic points calculation for latency chart
    let chartPath = $derived.by(() => {
        const width = 380;
        const height = 90;
        const data = latencyHistory.length > 1 ? latencyHistory : [0, 0];
        const maxVal = Math.max(...data, 80);
        const points = data.map((val, idx) => {
            const x = (idx / (data.length - 1)) * width;
            const y = height - (val / maxVal) * (height - 15);
            return { x, y };
        });

        const line = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
        const area = `${line} L ${width} ${height} L 0 ${height} Z`;
        return { line, area, points };
    });
</script>

<div class="reports-view animate-up">
        <!-- Header Section -->
        <div class="header-section">
            <h1>{t('systemStats.title')}</h1>
            <p class="subtitle">{t('systemStats.subtitle')}</p>
        </div>

        <!-- Main Stats Grid -->
        <div class="stats-layout">
            <!-- Left Side: Latency Chart -->
            <div class="left-pane">
                <!-- Latency Chart Card -->
                <div class="stat-card glass-card">
                    <div class="card-header header-chart-flex">
                        <div class="title-desc">
                            <span class="label">{t('systemStats.latencyLabel')}</span>
                            <span class="desc">{t('systemStats.latencyDesc')} ({uiState.serverUrl || t('systemStats.notConfigured')}).</span>
                        </div>
                        <button class="primary-btn" onclick={testNetworkConnection} disabled={isTestingNetwork}>
                            {isTestingNetwork ? 'Menguji...' : t('systemStats.testLatency')}
                        </button>
                    </div>

                    <!-- Interactive SVG Latency Chart -->
                    <div class="latency-chart-container">
                        <svg class="latency-svg" viewBox="0 0 380 90" preserveAspectRatio="none">
                            <defs>
                                <linearGradient id="chartGradReport" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.25"/>
                                    <stop offset="100%" stop-color="var(--accent)" stop-opacity="0.0"/>
                                </linearGradient>
                            </defs>
                            <!-- Grid Lines -->
                            <line x1="0" y1="20" x2="380" y2="20" stroke="var(--glass-border)" stroke-dasharray="3"/>
                            <line x1="0" y1="50" x2="380" y2="50" stroke="var(--glass-border)" stroke-dasharray="3"/>
                            <line x1="0" y1="80" x2="380" y2="80" stroke="var(--glass-border)" stroke-dasharray="3"/>

                            <!-- Area under path -->
                            <path d={chartPath.area} fill="url(#chartGradReport)"/>

                            <!-- Line Path -->
                            <path d={chartPath.line} fill="none" stroke="var(--accent)" stroke-width="2"/>

                            <!-- Scatter points -->
                            {#each chartPath.points as p, idx}
                                <circle cx={p.x} cy={p.y} r="3.5" fill="var(--bg-app)" stroke="var(--accent)" stroke-width="2"/>
                                <text x={p.x} y={p.y - 8} class="chart-label-val" fill="var(--text-main)">{latencyHistory[idx]}ms</text>
                            {/each}
                        </svg>
                    </div>
                    {#if networkTestResult}
                        <div class="status-msg success mt-12">{networkTestResult}</div>
                    {/if}
                </div>

                <!-- Diagnostics Grid -->
                <div class="diagnostics-grid">
                    <!-- Server Security -->
                    <div class="diag-card glass-card">
                        <span class="diag-title">{t('systemStats.connectionSecurity')}</span>
                        <div class="diag-value-row">
                            {#if uiState.serverUrl?.startsWith('https')}
                                <Lock size={18} class="icon secure" />
                                <span class="text secure">{t('systemStats.encrypted')}</span>
                            {:else if uiState.serverUrl}
                                <AlertTriangle size={18} class="icon warn" />
                                <span class="text warn">{t('systemStats.unencrypted')}</span>
                            {:else}
                                <HelpCircle size={18} class="icon gray" />
                                <span class="text gray">{t('systemStats.notConfigured')}</span>
                            {/if}
                        </div>
                    </div>

                    <!-- Network Status (honest online/offline indicator) -->
                    <div class="diag-card glass-card">
                        <span class="diag-title">{t('systemStats.networkSecurity')}</span>
                        <div class="diag-value-row">
                            {#if typeof navigator !== 'undefined' && navigator.onLine}
                                <Wifi size={18} class="icon secure" />
                                <span class="text secure">{t('statusBar.online')}</span>
                            {:else}
                                <WifiOff size={18} class="icon warn" />
                                <span class="text warn">{t('systemStats.offline')}</span>
                            {/if}
                        </div>
                    </div>

                    <!-- Bandwidth (honest: no fabricated measurement offline) -->
                    <div class="diag-card glass-card">
                        <span class="diag-title">{t('systemStats.bandwidth')}</span>
                        <div class="diag-value-row">
                            <span class="text gray">{t('systemStats.notTested')}</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Right Side: Specs & Updates -->
            <div class="right-pane">
                <!-- Specifications -->
                <div class="stat-card glass-card specs-card">
                    <div class="specs-title-row">
                        <Monitor size={18} class="monitor-icon" />
                        <h3>{t('systemStats.specsTitle')}</h3>
                    </div>
                    <div class="specs-table">
                        <div class="spec-row">
                            <span class="spec-lbl">{t('computer.computerName')}</span>
                            <span class="spec-val">{computerDetails.computer_name}</span>
                        </div>
                        <div class="spec-row">
                            <span class="spec-lbl">{t('computer.os')}</span>
                            <span class="spec-val">{computerDetails.os} ({computerDetails.arch})</span>
                        </div>
                        <div class="spec-row">
                            <span class="spec-lbl">{t('computer.cores')}</span>
                            <span class="spec-val">{computerDetails.cores} {t('systemStats.cores')}</span>
                        </div>
                        <div class="spec-row">
                            <span class="spec-lbl">{t('computer.clientVersion')}</span>
                            <span class="spec-val">{clientVersion}</span>
                        </div>
                        <div class="spec-row">
                            <span class="spec-lbl">{t('computer.lastSync')}</span>
                            <span class="spec-val">{lastSynced}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

<style>
    .reports-view {
        display: flex;
        flex-direction: column;
        gap: 24px;
        width: 100%;
        /* Layout adapts to the actual content width, not the viewport */
        container-type: inline-size;
    }

    .header-section {
        display: flex;
        flex-direction: column;
        gap: 6px;
    }

    .header-section h1 {
        font-size: calc(24px*var(--text-scale));
        font-weight: 900;
        color: var(--text-main);
        letter-spacing: -0.02em;
    }

    .subtitle {
        font-size: calc(13px*var(--text-scale));
        color: var(--text-dim);
    }

    /* Layout Grid */
    .stats-layout {
        display: grid;
        grid-template-columns: 1.2fr 1fr;
        gap: 20px;
        align-items: start;
    }

    @container (max-width: 800px) {
        .stats-layout {
            grid-template-columns: 1fr;
        }
    }

    .left-pane, .right-pane {
        display: flex;
        flex-direction: column;
        gap: 20px;
    }

    .stat-card {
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

    .title-desc {
        display: flex;
        flex-direction: column;
        gap: 4px;
    }

    .label {
        font-size: calc(14px*var(--text-scale));
        font-weight: 850;
        color: var(--text-main);
    }

    .desc {
        font-size: calc(12px*var(--text-scale));
        color: var(--text-dim);
        line-height: 1.4;
    }

    /* Buttons */
    .primary-btn {
        padding: 8px 14px;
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

    .primary-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
        transform: none;
    }

    /* Latency SVG Chart */
    .latency-chart-container {
        height: 110px;
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
        border-radius: 12px;
        overflow: hidden;
        position: relative;
        padding: 8px 0 0 0;
    }

    .latency-svg {
        width: 100%;
        height: 100%;
    }

    .chart-label-val {
        font-size: calc(7.5px*var(--text-scale));
        fill: var(--text-dim);
        font-weight: 700;
        text-anchor: middle;
    }

    /* Diagnostics Grid */
    .diagnostics-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 14px;
    }

    @container (max-width: 480px) {
        .diagnostics-grid {
            grid-template-columns: 1fr;
        }
    }

    .diag-card {
        padding: 16px;
        border-radius: 16px;
        display: flex;
        flex-direction: column;
        gap: 10px;
    }

    .diag-title {
        font-size: calc(10.5px*var(--text-scale));
        font-weight: 900;
        color: var(--text-dim);
        text-transform: uppercase;
        letter-spacing: 0.05em;
    }

    .diag-value-row {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: calc(13px*var(--text-scale));
        font-weight: 800;
    }

    .diag-value-row .text.secure {
        color: var(--color-success);
    }

    .diag-value-row .text.warn {
        color: var(--color-warning);
    }

    .diag-value-row .text.gray {
        color: var(--text-dim);
    }

    /* Specs card */
    .specs-card {
        padding: 20px;
    }

    .specs-title-row {
        display: flex;
        align-items: center;
        gap: 12px;
        border-bottom: 1px solid var(--glass-border);
        padding-bottom: 12px;
        margin-bottom: 8px;
    }

    :global(.monitor-icon) {
        color: var(--text-dim);
    }

    .specs-title-row h3 {
        font-size: calc(14.5px*var(--text-scale));
        font-weight: 850;
        color: var(--text-main);
    }

    .specs-table {
        display: flex;
        flex-direction: column;
    }

    .spec-row {
        display: flex;
        justify-content: space-between;
        padding: 11px 0;
        border-bottom: 1px solid var(--glass-border);
        font-size: calc(12.5px*var(--text-scale));
    }

    .spec-row:last-child {
        border-bottom: none;
    }

    .spec-lbl {
        color: var(--text-dim);
        font-weight: 700;
    }

    .spec-val {
        color: var(--text-main);
        font-weight: 800;
        text-align: right;
    }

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

    .mt-12 {
        margin-top: 12px;
    }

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
