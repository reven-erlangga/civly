<script lang="ts">
    import { uiState } from "$lib/stores/ui.svelte";
    import { fade, scale } from "svelte/transition";

    let urlInput = $state(uiState.serverUrl || "https://api.civly.id");
    let errorText = $state("");

    function handleSave() {
        errorText = "";
        const trimmed = urlInput.trim();
        if (!trimmed) {
            errorText = "URL Server tidak boleh kosong.";
            return;
        }

        try {
            // Validate URL format
            new URL(trimmed);
            uiState.saveServerConfig(trimmed);
        } catch {
            errorText = "Format URL tidak valid. Contoh: https://api.civly.id";
        }
    }
</script>

{#if uiState.showServerConfigGate}
    <div class="gate-backdrop" in:fade out:fade>
        <div class="gate-modal" in:scale={{ start: 0.96 }} out:scale={{ start: 0.98 }}>
            <div class="gate-header">
                <div class="title-block">
                    <div class="icon-server">
                        <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                            <path d="M19 15v3H5v-3h14m1-2H4c-.55 0-1 .45-1 1v5c0 .55.45 1 1 1h16c.55 0 1-.45 1-1v-5c0-.55-.45-1-1-1zM19 5v3H5V5h14m1-2H4c-.55 0-1 .45-1 1v5c0 .55.45 1 1 1h16c.55 0 1-.45 1-1V4c0-.55-.45-1-1-1z"/>
                        </svg>
                    </div>
                    <h3>Server Configuration</h3>
                    <p>Konfigurasikan alamat server API Civly Anda untuk menghubungkan data proyek dan aset.</p>
                </div>
            </div>

            <div class="gate-body">
                <div class="form-field">
                    <label for="server-url">Alamat URL Server</label>
                    <div class="input-wrap">
                        <input 
                            type="text" 
                            id="server-url" 
                            placeholder="https://api.civly.id"
                            bind:value={urlInput}
                            onkeydown={(e) => e.key === 'Enter' && handleSave()}
                        />
                    </div>
                    <span class="tip">Format: http://ip:port atau https://domain.com</span>
                </div>

                {#if errorText}
                    <div class="error-box" transition:fade>{errorText}</div>
                {/if}

                <div class="footer-actions">
                    <button class="btn-primary" onclick={handleSave}>
                        Simpan & Lanjutkan
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="5" y1="12" x2="19" y2="12"></line>
                            <polyline points="12 5 19 12 12 19"></polyline>
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    </div>
{/if}

<style>
    .gate-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.5);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        z-index: 999999;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
    }

    .gate-modal {
        width: min(500px, 92vw);
        background: var(--bg-window);
        border: 1px solid var(--glass-border);
        border-radius: var(--radius-floating);
        box-shadow: var(--glass-shadow);
        overflow: hidden;
    }

    .gate-header {
        padding: 28px 28px 20px 28px;
        border-bottom: 1px solid var(--glass-border);
    }

    .title-block {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }

    .icon-server {
        color: var(--accent);
        background: var(--accent-dim, rgba(10, 132, 255, 0.12));
        width: 44px;
        height: 44px;
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-bottom: 8px;
    }

    h3 {
        font-size: 18px;
        font-weight: 850;
        color: var(--text-main);
        letter-spacing: -0.02em;
    }

    p {
        font-size: 12.5px;
        font-weight: 650;
        color: var(--text-dim);
        line-height: 1.5;
    }

    .gate-body {
        padding: 24px 28px 28px 28px;
        display: flex;
        flex-direction: column;
        gap: 18px;
    }

    .form-field {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }

    .form-field label {
        font-size: 11px;
        font-weight: 800;
        color: var(--text-dim);
        text-transform: uppercase;
        letter-spacing: 0.05em;
    }

    .input-wrap {
        display: flex;
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
        border-radius: var(--radius-md);
        padding: 12px 16px;
        transition: all 0.2s;
    }

    .input-wrap:focus-within {
        border-color: var(--accent);
        box-shadow: 0 0 0 1px var(--accent);
    }

    .input-wrap input {
        background: transparent;
        border: none;
        outline: none;
        color: var(--text-main);
        font-size: 13.5px;
        width: 100%;
        font-weight: 600;
    }

    .tip {
        font-size: 11px;
        color: var(--text-dim);
        font-weight: 500;
    }

    .error-box {
        padding: 12px;
        border-radius: 14px;
        background: rgba(255, 69, 58, 0.08);
        border: 1px solid rgba(255, 69, 58, 0.18);
        color: #ff453a;
        font-size: 12px;
        font-weight: 700;
        line-height: 1.4;
    }

    .footer-actions {
        display: flex;
        justify-content: flex-end;
        margin-top: 10px;
    }

    .btn-primary {
        background: var(--accent);
        color: white;
        border-radius: var(--radius-md);
        padding: 12px 20px;
        font-size: 13.5px;
        font-weight: 750;
        display: flex;
        align-items: center;
        gap: 8px;
        transition: all 0.2s;
        box-shadow: 0 4px 12px rgba(10, 132, 255, 0.2);
    }

    .btn-primary:hover {
        opacity: 0.9;
        transform: translateY(-1px);
    }
</style>
