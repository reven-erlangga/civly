<script lang="ts">
    import { uiState } from "$lib/stores/ui.svelte";
    import { fade, scale } from "svelte/transition";
    import { Server, ArrowRight } from "@lucide/svelte";
    import { t } from "$lib/utils/i18n";

    let urlInput = $state(uiState.serverUrl || "https://api.civly.id");
    let errorText = $state("");

    function handleSave() {
        errorText = "";
        const trimmed = urlInput.trim();
        if (!trimmed) {
            errorText = t('preferences.urlEmpty');
            return;
        }

        try {
            // Validate URL format
            new URL(trimmed);
            uiState.saveServerConfig(trimmed);
        } catch {
            errorText = t('preferences.urlInvalid');
        }
    }
</script>

{#if uiState.showServerConfigGate}
    <div class="gate-backdrop" in:fade out:fade>
        <div class="gate-modal" in:scale={{ start: 0.96 }} out:scale={{ start: 0.98 }}>
            <div class="gate-header">
                <div class="title-block">
                    <div class="icon-server">
                        <Server size={22} />
                    </div>
                    <h3>{t('serverConfig.title')}</h3>
                    <p>{t('serverConfig.urlTip')}</p>
                </div>
            </div>

            <div class="gate-body">
                <div class="form-field">
                    <label for="server-url">{t('serverConfig.urlLabel')}</label>
                    <div class="input-wrap">
                        <input 
                            type="text" 
                            id="server-url" 
                            placeholder={t('serverConfig.urlPlaceholder')}
                            bind:value={urlInput}
                            onkeydown={(e) => e.key === 'Enter' && handleSave()}
                        />
                    </div>
                    <span class="tip">{t('serverConfig.urlTip')}</span>
                </div>

                {#if errorText}
                    <div class="error-box" transition:fade>{errorText}</div>
                {/if}

                <div class="footer-actions">
                    <button class="btn-ghost" onclick={() => (uiState.showServerConfigGate = false)}>
                        {t('serverConfig.useOffline')}
                    </button>
                    <button class="btn-primary" onclick={handleSave}>
                        {t('serverConfig.connect')}
                        <ArrowRight size={16} stroke-width={2.5} />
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
        background: var(--accent-dim);
        width: 44px;
        height: 44px;
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-bottom: 8px;
    }

    h3 {
        font-size: calc(18px*var(--text-scale));
        font-weight: 850;
        color: var(--text-main);
        letter-spacing: -0.02em;
    }

    p {
        font-size: calc(12.5px*var(--text-scale));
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
        font-size: calc(11px*var(--text-scale));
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
        font-size: calc(13.5px*var(--text-scale));
        width: 100%;
        font-weight: 600;
    }

    .tip {
        font-size: calc(11px*var(--text-scale));
        color: var(--text-dim);
        font-weight: 500;
    }

    .error-box {
        padding: 12px;
        border-radius: 14px;
        background: color-mix(in srgb, var(--color-danger) 8%, transparent);
        border: 1px solid color-mix(in srgb, var(--color-danger) 18%, transparent);
        color: var(--color-danger);
        font-size: calc(12px*var(--text-scale));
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
        font-size: calc(13.5px*var(--text-scale));
        font-weight: 750;
        display: flex;
        align-items: center;
        gap: 8px;
        transition: all 0.2s;
        box-shadow: var(--shadow-accent-sm);
    }

    .btn-primary:hover {
        opacity: 0.9;
        transform: translateY(-1px);
    }

    .btn-ghost {
        background: transparent;
        color: var(--text-dim);
        border-radius: var(--radius-md);
        padding: 12px 16px;
        font-size: calc(13px*var(--text-scale));
        font-weight: 650;
        border: 1px solid var(--glass-border);
        transition: all 0.2s;
    }

    .btn-ghost:hover {
        color: var(--text-main);
        border-color: var(--accent);
    }
</style>
