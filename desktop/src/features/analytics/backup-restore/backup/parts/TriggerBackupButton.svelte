<script lang="ts">
    import { Upload } from "@lucide/svelte";
    import { t } from "$lib/utils/i18n";
    import { isCreating, createBackupSnapshot } from "../stores/trigger-backup.stores";

    let {
        disabled = false,
        title,
    }: { disabled?: boolean; title?: string } = $props();
</script>

<button
    class="btn-primary"
    onclick={() => createBackupSnapshot()}
    disabled={disabled || $isCreating}
    {title}
    type="button"
>
    {#if $isCreating}
        <div class="spinner"></div>
        {t('backup.creatingSnapshot')}
    {:else}
        <Upload size="18" />
        {t('backup.createSnapshot')}
    {/if}
</button>

<style>
    .btn-primary {
        background: var(--accent);
        color: #fff;
        border: none;
        padding: 12px 24px;
        border-radius: 12px;
        font-weight: 700;
        display: flex;
        align-items: center;
        gap: 10px;
        cursor: pointer;
        box-shadow: var(--shadow-accent-lg);
        transition: all 0.3s;
    }
    .btn-primary:hover:not(:disabled) {
        transform: translateY(-2px);
        box-shadow: var(--shadow-accent-xl);
    }
    .btn-primary:disabled {
        opacity: 0.7;
        cursor: not-allowed;
    }
    .spinner {
        width: 14px;
        height: 14px;
        border: 2px solid rgba(255, 255, 255, 0.3);
        border-top-color: #fff;
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
    }
    @keyframes spin {
        to {
            transform: rotate(360deg);
        }
    }
</style>
