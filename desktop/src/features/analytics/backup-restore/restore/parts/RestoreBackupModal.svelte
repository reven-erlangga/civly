<script lang="ts">
    import { t } from "$lib/utils/i18n";
    import {
        restoreTarget,
        restoreOpen,
        restoreBusy,
        restoreError,
        closeConfirmRestore,
        confirmRestore,
    } from "../stores/restore-backup.stores";
</script>

{#if $restoreOpen}
    <div
        class="modal-overlay"
        role="presentation"
        onclick={closeConfirmRestore}
        onkeydown={(e) => e.stopPropagation()}
    >
        <!-- svelte-ignore a11y_click_events_have_key_events -->
        <div
            class="modal-content glass-card"
            role="dialog"
            aria-modal="true"
            tabindex="0"
            onclick={(e) => e.stopPropagation()}
            onkeydown={(e) => e.stopPropagation()}
        >
            <div class="modal-header-box">
                <div class="warning-icon">!</div>
                <h2>{t('backup.restoreTitle')}</h2>
                <p>
                    {t('backup.confirmRestoreDesc', {
                        filename: $restoreTarget?.filename ?? '',
                    })}
                </p>
                {#if $restoreError}
                    <p class="error-text">{$restoreError}</p>
                {/if}
            </div>
            <div class="modal-footer">
                <button class="btn-cancel" onclick={closeConfirmRestore}>
                    {t('backup.cancel')}
                </button>
                <button
                    class="btn-restore"
                    onclick={() => confirmRestore()}
                    disabled={$restoreBusy}
                >
                    {$restoreBusy ? 'Memulihkan...' : t('backup.confirmRestore')}
                </button>
            </div>
        </div>
    </div>
{/if}

<style>
    .modal-overlay {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.4);
        backdrop-filter: blur(10px);
        z-index: 1000;
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .modal-content {
        width: 400px;
        padding: 40px;
        text-align: center;
    }
    .warning-icon {
        width: 60px;
        height: 60px;
        background: #fff1c1;
        color: #856404;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: calc(32px*var(--text-scale));
        font-weight: 900;
        margin: 0 auto 20px;
    }
    .modal-header-box h2 {
        font-size: calc(24px*var(--text-scale));
        font-weight: 800;
        margin-bottom: 8px;
    }
    .modal-header-box p {
        font-size: calc(14px*var(--text-scale));
        color: var(--text-dim);
        margin-bottom: 24px;
    }
    .error-text {
        color: #721c24;
        font-weight: 700;
    }
    .modal-footer {
        display: flex;
        gap: 12px;
    }
    .btn-cancel {
        flex: 1;
        padding: 12px;
        border-radius: 12px;
        border: none;
        background: rgba(0, 0, 0, 0.05);
        font-weight: 700;
        cursor: pointer;
        color: var(--text-main);
    }
    .btn-restore {
        flex: 1;
        padding: 12px;
        border-radius: 12px;
        border: none;
        background: var(--color-danger);
        color: #fff;
        font-weight: 700;
        cursor: pointer;
    }
    .btn-restore:disabled {
        opacity: 0.6;
        cursor: not-allowed;
    }
</style>
