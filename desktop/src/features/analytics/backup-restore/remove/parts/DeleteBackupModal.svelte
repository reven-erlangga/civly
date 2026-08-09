<script lang="ts">
    import { t } from "$lib/utils/i18n";
    import {
        deleteTarget,
        deleteOpen,
        deleteBusy,
        deleteError,
        closeConfirmDelete,
        confirmDelete,
    } from "../stores/delete-backup.stores";
</script>

{#if $deleteOpen}
    <div
        class="modal-overlay"
        role="presentation"
        onclick={closeConfirmDelete}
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
                <h2>{t('backup.deleteTitle')}</h2>
                <p>
                    {t('backup.confirmDeleteDesc', {
                        filename: $deleteTarget?.filename ?? '',
                    })}
                </p>
                {#if $deleteError}
                    <p class="error-text">{$deleteError}</p>
                {/if}
            </div>
            <div class="modal-footer">
                <button class="btn-cancel" onclick={closeConfirmDelete}>
                    {t('backup.cancel')}
                </button>
                <button
                    class="btn-restore"
                    onclick={() => confirmDelete()}
                    disabled={$deleteBusy}
                >
                    {$deleteBusy ? 'Menghapus...' : t('backup.confirmDelete')}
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
