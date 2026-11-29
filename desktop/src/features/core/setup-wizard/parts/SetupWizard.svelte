<script lang="ts">
    import { fade, scale } from "svelte/transition";
    import { Building, Check, ChevronLeft, ChevronRight, Monitor, Palette, Server, Sparkles } from "@lucide/svelte";
    import { t, setLanguage } from "$lib/utils/i18n";
    import { themeState } from "../../theme/stores/theme.svelte";
    import { uiState } from "$lib/stores/ui/ui.svelte";
    import { FlagIcon } from "$lib/components/atoms/flag-icon";
    import { setupWizardStore } from "../stores/setup-wizard.stores";

    const { step, language, layout, fontSize, serverUrl, isFinishing, next, prev, finish } = setupWizardStore;

    /**
     * Invoked by the boot sequence once the last step is submitted. Waiting for
     * `finish()` guarantees the language/layout/server preferences are already
     * persisted before the main shell is revealed.
     */
    let { onFinish = () => {} }: { onFinish?: () => void } = $props();

    async function handleFinish() {
        await finish();
        onFinish();
    }

    const steps = [
        { label: t('setupWizard.welcome'), icon: Sparkles },
        { label: t('setupWizard.preferences'), icon: Palette },
        { label: t('setupWizard.server'), icon: Server },
    ];

    function selectLanguage(lang: string) {
        language.set(lang);
        setLanguage(lang);
    }

    const layouts = [
        { id: "left", label: t('preferences.left') },
        { id: "center", label: t('preferences.center') },
        { id: "right", label: t('preferences.right') },
        { id: "full", label: t('preferences.full') },
    ] as const;
    const fontSizes = [
        { id: "small", label: t('preferences.small') },
        { id: "medium", label: t('preferences.medium') },
        { id: "large", label: t('preferences.large') },
    ] as const;

    function saveServerUrl() {
        const url = $serverUrl.trim();
        if (!url) return;
        try {
            new URL(url);
            uiState.saveServerConfig(url);
        } catch {
            // Biarkan user memvalidasi sendiri; simpan hanya URL yang valid.
        }
    }
</script>

<div
    class="wizard-overlay"
    data-theme={themeState.theme}
    transition:fade={{ duration: 200 }}
    role="presentation"
>
    <div class="wizard-panel glass-card" transition:scale={{ start: 0.96, duration: 200 }} role="dialog" aria-modal="true">
        <!-- Header -->
        <div class="wizard-header">
            <div class="brand">
                <div class="brand-icon"><Building size={20} /></div>
                <div>
                    <h2 class="brand-title">Civly</h2>
                    <p class="brand-sub">{t('setupWizard.subtitle')}</p>
                </div>
            </div>
            <div class="step-indicator">
                {#each steps as s, i}
                    <div class="step-dot {i === $step ? 'active' : ''} {i < $step ? 'done' : ''}">
                        {#if i < $step}<Check size={12} />{:else}<s.icon size={12} />{/if}
                    </div>
                    {#if i < steps.length - 1}
                        <div class="step-line {i < $step ? 'done' : ''}"></div>
                    {/if}
                {/each}
            </div>
        </div>

        <!-- Body -->
        <div class="wizard-body">
            {#if $step === 0}
                <h3 class="step-title">{t('setupWizard.welcomeTitle')}</h3>
                <p class="step-desc">{t('setupWizard.welcomeDesc')}</p>
                <div class="language-picker">
                    <button class="lang-option {($language === 'id') ? 'active' : ''}" onclick={() => selectLanguage('id')}>
                        <span class="lang-flag"><FlagIcon code="id" label="Bahasa Indonesia" /></span>
                        <span class="lang-name">Bahasa Indonesia</span>
                        {#if $language === 'id'}<Check size={16} class="lang-check" />{/if}
                    </button>
                    <button class="lang-option {($language === 'en') ? 'active' : ''}" onclick={() => selectLanguage('en')}>
                        <span class="lang-flag"><FlagIcon code="en" label="English" /></span>
                        <span class="lang-name">English</span>
                        {#if $language === 'en'}<Check size={16} class="lang-check" />{/if}
                    </button>
                </div>
            {:else if $step === 1}
                <h3 class="step-title">{t('setupWizard.preferencesTitle')}</h3>
                <p class="step-desc">{t('setupWizard.preferencesDesc')}</p>

                <div class="pref-section">
                    <span class="pref-label">{t('preferences.layout')}</span>
                    <div class="layout-picker">
                        {#each layouts as l}
                            <button class="layout-option {($layout === l.id) ? 'active' : ''}" onclick={() => layout.set(l.id)}>
                                <div class="layout-preview {l.id}">
                                    <span class="preview-main"></span>
                                </div>
                                <span class="layout-name">{l.label}</span>
                            </button>
                        {/each}
                    </div>
                </div>

                <div class="pref-section">
                    <span class="pref-label">{t('preferences.fontSize')}</span>
                    <div class="font-picker">
                        {#each fontSizes as f}
                            <button class="font-option {($fontSize === f.id) ? 'active' : ''}" onclick={() => fontSize.set(f.id)}>
                                <Monitor size={14} />
                                <span class="font-name">{f.label}</span>
                            </button>
                        {/each}
                    </div>
                </div>
            {:else}
                <h3 class="step-title">{t('setupWizard.serverTitle')}</h3>
                <p class="step-desc">{t('setupWizard.serverDesc')}</p>
                <input
                    type="text"
                    class="server-input"
                    placeholder={t('setupWizard.serverPlaceholder')}
                    value={$serverUrl}
                    oninput={(e) => serverUrl.set((e.target as HTMLInputElement).value)}
                    onchange={saveServerUrl}
                />
                <p class="step-hint">{t('setupWizard.serverHint')}</p>
            {/if}
        </div>

        <!-- Footer actions -->
        <div class="wizard-footer">
            {#if $step > 0}
                <button class="btn ghost" onclick={prev}>
                    <ChevronLeft size={15} />
                    {t('common.back')}
                </button>
            {:else}
                <span></span>
            {/if}

            {#if $step === 0}
                <button class="btn primary" onclick={next}>
                    {t('common.next')}
                    <ChevronRight size={15} />
                </button>
            {:else if $step === 1}
                <button class="btn primary" onclick={next}>
                    {t('common.next')}
                    <ChevronRight size={15} />
                </button>
            {:else}
                <button class="btn primary" onclick={handleFinish} disabled={$isFinishing}>
                    {$isFinishing ? t('common.loading') : t('setupWizard.finish')}
                </button>
            {/if}
        </div>
    </div>
</div>

<style>
    .wizard-overlay {
        position: fixed;
        inset: 0;
        z-index: 2000000;
        /* Matches the app surface (`--bg-app`) instead of a hard-coded black
           scrim, so the wizard reads as part of Civly in both themes and stays
           consistent with the permission gate backdrop. */
        background: var(--bg-app);
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
    }

    .wizard-panel {
        width: 100%;
        max-width: 560px;
        max-height: calc(100vh - 48px);
        overflow-y: auto;
        padding: 28px;
        display: flex;
        flex-direction: column;
        gap: 24px;
    }

    .wizard-header {
        display: flex;
        flex-direction: column;
        gap: 18px;
    }

    .brand {
        display: flex;
        align-items: center;
        gap: 12px;
    }

    .brand-icon {
        width: 42px;
        height: 42px;
        border-radius: 14px;
        background: var(--accent-dim);
        color: var(--accent);
        display: flex;
        align-items: center;
        justify-content: center;
    }

    .brand-title {
        margin: 0;
        font-size: calc(18px*var(--text-scale));
        font-weight: 900;
        color: var(--text-main);
        letter-spacing: -0.01em;
    }

    .brand-sub {
        margin: 0;
        font-size: calc(12px*var(--text-scale));
        color: var(--text-dim);
    }

    .step-indicator {
        display: flex;
        align-items: center;
        gap: 6px;
    }

    .step-dot {
        width: 26px;
        height: 26px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        background: var(--bg-card);
        border: 1.5px solid var(--glass-border);
        color: var(--text-dim);
        flex-shrink: 0;
    }

    .step-dot.active {
        background: var(--accent);
        border-color: var(--accent);
        color: #fff;
    }

    .step-dot.done {
        background: var(--accent-dim);
        border-color: var(--accent);
        color: var(--accent);
    }

    .step-line {
        flex: 1;
        height: 2px;
        background: var(--glass-border);
        border-radius: 2px;
    }

    .step-line.done {
        background: var(--accent);
    }

    .wizard-body {
        display: flex;
        flex-direction: column;
        gap: 16px;
        flex: 1;
    }

    .step-title {
        margin: 0;
        font-size: calc(20px*var(--text-scale));
        font-weight: 900;
        color: var(--text-main);
        letter-spacing: -0.01em;
    }

    .step-desc {
        margin: 0;
        font-size: calc(13px*var(--text-scale));
        color: var(--text-dim);
        line-height: 1.55;
    }

    .language-picker {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
        margin-top: 8px;
    }

    .lang-option {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 16px;
        border-radius: 14px;
        border: 1.5px solid var(--glass-border);
        background: var(--bg-card);
        cursor: pointer;
        transition: all 0.15s;
        text-align: left;
    }

    .lang-option:hover {
        border-color: var(--accent);
    }

    .lang-option.active {
        border-color: var(--accent);
        background: var(--accent-dim);
    }

    .lang-flag {
        display: inline-flex;
        align-items: center;
        justify-content: center;
    }

    .lang-name {
        font-size: calc(13px*var(--text-scale));
        font-weight: 800;
        color: var(--text-main);
        flex: 1;
    }

    .lang-check {
        color: var(--accent);
    }

    .pref-section {
        display: flex;
        flex-direction: column;
        gap: 10px;
    }

    .pref-label {
        font-size: calc(11px*var(--text-scale));
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--text-dim);
    }

    .layout-picker {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 10px;
    }

    .layout-option {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
        padding: 12px 6px;
        border-radius: 12px;
        border: 1.5px solid var(--glass-border);
        background: var(--bg-card);
        cursor: pointer;
        transition: all 0.15s;
    }

    .layout-option:hover,
    .layout-option.active {
        border-color: var(--accent);
    }

    .layout-option.active {
        background: var(--accent-dim);
    }

    .layout-preview {
        width: 56px;
        height: 36px;
        border-radius: 6px;
        background: var(--bg-window);
        border: 1px solid var(--glass-border);
        position: relative;
        display: flex;
        padding: 4px;
    }

    .preview-main {
        width: 70%;
        height: 100%;
        background: var(--accent-dim);
        border-radius: 3px;
    }

    .layout-preview.left .preview-main {
        margin-right: auto;
    }

    .layout-preview.center .preview-main {
        margin: 0 auto;
    }

    .layout-preview.right .preview-main {
        margin-left: auto;
    }

    .layout-preview.full .preview-main {
        width: 100%;
    }

    .layout-name {
        font-size: calc(11px*var(--text-scale));
        font-weight: 700;
        color: var(--text-main);
    }

    .font-picker {
        display: flex;
        gap: 10px;
    }

    .font-option {
        flex: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 12px;
        border-radius: 12px;
        border: 1.5px solid var(--glass-border);
        background: var(--bg-card);
        cursor: pointer;
        transition: all 0.15s;
        color: var(--text-dim);
    }

    .font-option:hover,
    .font-option.active {
        border-color: var(--accent);
        color: var(--accent);
    }

    .font-option.active {
        background: var(--accent-dim);
    }

    .font-name {
        font-size: calc(12px*var(--text-scale));
        font-weight: 800;
    }

    .server-input {
        width: 100%;
        height: 42px;
        padding: 0 14px;
        border-radius: 12px;
        border: 1.5px solid var(--glass-border);
        background: var(--bg-card);
        color: var(--text-main);
        font-size: calc(13px*var(--text-scale));
        font-weight: 600;
        outline: none;
        transition: all 0.15s;
    }

    .server-input:focus {
        border-color: var(--accent);
        box-shadow: 0 0 0 3px var(--accent-dim);
    }

    .step-hint {
        margin: 0;
        font-size: calc(11.5px*var(--text-scale));
        color: var(--text-dim);
        line-height: 1.5;
    }

    .wizard-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding-top: 18px;
        border-top: 1px solid var(--glass-border);
    }

    .footer-actions {
        display: flex;
        gap: 10px;
        align-items: center;
    }

    .btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 10px 18px;
        border-radius: 12px;
        font-size: calc(12.5px*var(--text-scale));
        font-weight: 800;
        cursor: pointer;
        transition: all 0.15s;
        border: none;
    }

    .btn.primary {
        background: var(--accent);
        color: #fff;
    }

    .btn.primary:hover {
        opacity: 0.9;
    }

    .btn.primary:disabled {
        opacity: 0.4;
        cursor: not-allowed;
    }

    .btn.ghost {
        background: transparent;
        color: var(--text-dim);
        border: 1px solid var(--glass-border);
    }

    .btn.ghost:hover {
        color: var(--text-main);
        border-color: var(--text-dim);
    }
</style>
