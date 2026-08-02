<script lang="ts">
  import { onMount } from "svelte";
  import { fade, fly, scale } from "svelte/transition";
  import { Upload, Download, Trash2, RefreshCw, Cloud } from "@lucide/svelte";
  import { createBackupStore } from "../stores/backup.stores";
    import { t } from "$lib/utils/i18n";

  const backupStore = createBackupStore();

  let {
    filteredBackups,
    searchQuery,
    isCreating,
    showRestoreModal,
    showDeleteModal,
    selectedBackup,
    storageUsed,
    isLoading,
    message,
    status,
    autoBackupStatus,
    setSearchQuery,
    openRestoreModal,
    closeRestoreModal,
    openDeleteModal,
    closeDeleteModal,
    loadBackups,
    createBackup,
    doRestore,
    doDelete,
    dismissAlert,
  } = $derived(backupStore);

  onMount(() => {
    loadBackups();
  });

  function handleCreateBackup() {
    createBackup();
  }

  function handleRestore() {
    const backup = $selectedBackup;
    if (backup) {
      doRestore(backup.id);
    }
  }

  function handleDelete() {
    const backup = $selectedBackup;
    if (backup) {
      doDelete(backup.id);
    }
  }

  function getStatusClass(status: string): string {
    switch (status) {
      case "success": return "badge-success";
      case "failed": return "badge-danger";
      case "restored": return "badge-warning";
      default: return "";
    }
  }

  function formatDate(dateStr: string | null): string {
    if (!dateStr) return "-";
    const d = new Date(dateStr);
    return d.toLocaleDateString("id-ID", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function formatSize(bytes: number): string {
    if (bytes === 0) return "0 B";
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), sizes.length - 1);
    const value = bytes / Math.pow(1024, i);
    return `${value.toFixed(i === 0 ? 0 : 1)} ${sizes[i]}`;
  }
</script>

{#if $isLoading && $filteredBackups.length === 0}
  <div class="loading-state">
    <div class="spinner-lg"></div>
    <p>{t('backup.loadingDesc')}</p>
  </div>
{:else}
  <div class="page-header">
    <div class="header-left">
      <h1>{t('backup.title')}</h1>
      <p>{t('backup.manageSnapshots')}</p>
    </div>
    <div class="header-actions">
      <button class="btn-refresh" onclick={() => loadBackups()} title={t('backup.refreshTitle')}>
        <RefreshCw size="16" />
      </button>
      <button class="btn-primary" onclick={handleCreateBackup} disabled={$isCreating}>
        {#if $isCreating}
          <div class="spinner"></div> {t('backup.creatingSnapshot')}
        {:else}
          <Upload size="18" />
          {t('backup.createSnapshot')}
        {/if}
      </button>
    </div>
  </div>

  {#if $status === "error" && $message}
    <div class="alert alert-error" transition:fade>
      <span>{$message}</span>
      <button class="alert-close" onclick={dismissAlert}>&times;</button>
    </div>
  {/if}

  {#if $status === "success" && $message}
    <div class="alert alert-success" transition:fade>
      <span>{$message}</span>
      <button class="alert-close" onclick={dismissAlert}>&times;</button>
    </div>
  {/if}

  <div class="backup-grid">
    <!-- Stats Section -->
    <div class="stats-row">
      <div class="stat-card glass-card">
        <span class="label">{t('backup.totalSnapshots')}</span>
        <span class="value">{$filteredBackups.length}</span>
        <span class="subtext">{t('backup.lastCreated')} {$filteredBackups.length > 0 ? formatDate($filteredBackups[0].createdAt) : t('backup.never')}</span>
      </div>
      <div class="stat-card glass-card">
        <span class="label">{t('backup.storageUsed')}</span>
        <span class="value">{$storageUsed}</span>
        <span class="subtext">{t('backup.backupFiles')}</span>
      </div>
      <div class="stat-card glass-card">
        <span class="label">{t('backup.autoBackup')}</span>
        <span class="value" class:success={$autoBackupStatus.enabled}>{$autoBackupStatus.enabled ? t('backup.autoBackupEnabled') : t('backup.autoBackupNA')}</span>
        <span class="subtext">{$autoBackupStatus.enabled ? `${$autoBackupStatus.count} ${t('backup.autoBackupCount')}` : t('backup.manualMode')}</span>
      </div>
    </div>

    <!-- Main History Table -->
    <div class="history-card glass-card">
      <div class="card-header">
        <h3>{t('backup.snapshotHistory')}</h3>
        <div class="filters">
          <input
            type="text"
            placeholder={t('backup.searchPlaceholder')}
            class="search-input"
            bind:value={$searchQuery}
            oninput={() => setSearchQuery($searchQuery)}
          />
        </div>
      </div>
      <div class="table-container">
        <table>
          <thead>
            <tr>
              <th>{t('backup.snapshotName')}</th>
              <th>{t('backup.createdDate')}</th>
              <th>{t('backup.size')}</th>
              <th>{t('backup.status')}</th>
              <th>{t('backup.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {#each $filteredBackups as backup, i (backup.id)}
              <tr in:fly={{ y: 20, delay: i * 50 }}>
                <td>
                  <div class="name-cell">
                    <div class="icon-bg">
                      <Download size="14" />
                    </div>
                    <span class="name">{backup.filename}</span>
                    {#if backup.remoteUrl}
                      <span class="remote-badge" title={backup.remoteUrl}>
                        <Cloud size="12" />
                        {t('backup.remote')}
                      </span>
                    {/if}
                  </div>
                </td>
                <td>{formatDate(backup.createdAt)}</td>
                <td>{formatSize(backup.fileSize)}</td>
                <td>
                  <span class="badge {getStatusClass(backup.status)}">
                    {backup.status === "success" ? t('backup.success') : backup.status === "failed" ? t('backup.failed') : t('backup.restored')}
                  </span>
                </td>
                <td class="actions">
                  <button
                    class="action-btn restore"
                    onclick={() => openRestoreModal(backup)}
                    disabled={backup.status !== "success"}
                  >
                    {t('backup.restore')}
                  </button>
                  <button
                    class="action-btn icon danger"
                    onclick={() => openDeleteModal(backup)}
                    aria-label={t('backup.deleteBackup')}
                  >
                    <Trash2 size="16" />
                  </button>
                </td>
              </tr>
            {:else}
              <tr>
                <td colspan="5" class="empty-state">
                  <p>{t('backup.emptyDesc')}</p>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  </div>
{/if}

{#if $showRestoreModal}
  <div class="modal-overlay" transition:fade onclick={closeRestoreModal} role="presentation">
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <div class="modal-content glass-card" transition:scale={{ start: 0.95 }} onclick={e => e.stopPropagation()} onkeydown={e => e.stopPropagation()} role="dialog" aria-modal="true" tabindex="0">
      <div class="modal-header-box">
        <div class="warning-icon">!</div>
        <h2>{t('backup.restoreTitle')}</h2>
        <p>{t('backup.confirmRestoreDesc', { filename: $selectedBackup?.filename ?? '' })}</p>
      </div>
      <div class="modal-footer">
        <button class="btn-cancel" onclick={closeRestoreModal}>{t('backup.cancel')}</button>
        <button class="btn-restore" onclick={handleRestore}>{t('backup.confirmRestore')}</button>
      </div>
    </div>
  </div>
{/if}

{#if $showDeleteModal}
  <div class="modal-overlay" transition:fade onclick={closeDeleteModal} role="presentation">
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <div class="modal-content glass-card" transition:scale={{ start: 0.95 }} onclick={e => e.stopPropagation()} onkeydown={e => e.stopPropagation()} role="dialog" aria-modal="true" tabindex="0">
      <div class="modal-header-box">
        <div class="warning-icon">!</div>
        <h2>{t('backup.deleteTitle')}</h2>
        <p>{t('backup.confirmDeleteDesc', { filename: $selectedBackup?.filename ?? '' })}</p>
      </div>
      <div class="modal-footer">
        <button class="btn-cancel" onclick={closeDeleteModal}>{t('backup.cancel')}</button>
        <button class="btn-restore" onclick={handleDelete}>{t('backup.confirmDelete')}</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 32px;
  }

  h1 { font-size: 24px; font-weight: 900; letter-spacing: -0.02em; margin-bottom: 4px; }
  p { color: var(--text-dim); font-size: 13px; }

  .header-actions {
    display: flex;
    gap: 12px;
    align-items: center;
  }

  .btn-refresh {
    width: 40px;
    height: 40px;
    border-radius: 12px;
    border: none;
    background: rgba(0,0,0,0.05);
    color: var(--text-dim);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.2s;
  }
  .btn-refresh:hover { background: rgba(0,0,0,0.1); color: var(--text-main); }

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
    box-shadow: 0 8px 24px rgba(10, 132, 255, 0.3);
    transition: all 0.3s;
  }
  .btn-primary:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 12px 32px rgba(10, 132, 255, 0.4); }
  .btn-primary:disabled { opacity: 0.7; cursor: not-allowed; }

  .backup-grid {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  .stats-row {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 20px;
  }

  .stat-card {
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .stat-card .label { font-size: 11px; font-weight: 800; text-transform: uppercase; color: var(--text-dim); letter-spacing: 0.05em; }
  .stat-card .value { font-size: 28px; font-weight: 850; color: var(--text-main); }
  .stat-card .value.success { color: #32d74b; }
  .stat-card .subtext { font-size: 12px; color: var(--text-muted); }

  .history-card {
    padding: 0;
    overflow: hidden;
  }

  .card-header {
    padding: 24px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 1px solid var(--glass-border);
  }
  .card-header h3 { font-size: 18px; font-weight: 700; }

  .search-input {
    background: rgba(0,0,0,0.05);
    border: none;
    padding: 8px 16px;
    border-radius: 8px;
    font-size: 13px;
    width: 240px;
    outline: none;
    color: var(--text-main);
  }

  .table-container { width: 100%; overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; text-align: left; }
  th { padding: 16px 24px; font-size: 11px; font-weight: 800; text-transform: uppercase; color: var(--text-dim); background: rgba(0,0,0,0.02); }
  td { padding: 16px 24px; font-size: 14px; border-bottom: 1px solid var(--glass-border); }
  tr:last-child td { border-bottom: none; }

  .name-cell { display: flex; align-items: center; gap: 12px; }
  .icon-bg { width: 28px; height: 28px; background: var(--accent-dim); color: var(--accent); border-radius: 8px; display: flex; align-items: center; justify-content: center; }
  .name { font-weight: 600; }

  .remote-badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 8px;
    border-radius: 6px;
    font-size: 10px;
    font-weight: 700;
    background: rgba(10, 132, 255, 0.1);
    color: var(--accent);
    white-space: nowrap;
  }

  .badge { padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 700; }
  .badge-success { background: #d4edda; color: #155724; }
  .badge-danger { background: #f8d7da; color: #721c24; }
  .badge-warning { background: #fff3cd; color: #856404; }

  .actions { display: flex; gap: 8px; }
  .action-btn { padding: 6px 12px; border-radius: 6px; font-size: 12px; font-weight: 700; border: none; cursor: pointer; transition: all 0.2s; }
  .action-btn.restore { background: var(--accent); color: #fff; }
  .action-btn.restore:disabled { opacity: 0.5; cursor: not-allowed; }
  .action-btn.icon { width: 32px; height: 32px; padding: 0; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.05); color: var(--text-dim); }
  .action-btn.icon.danger { background: rgba(255, 59, 48, 0.08); color: #ff3b30; }
  .action-btn.icon.danger:hover { background: rgba(255, 59, 48, 0.15); }

  .spinner { width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.8s linear infinite; }
  .spinner-lg { width: 32px; height: 32px; border: 3px solid var(--glass-border); border-top-color: var(--accent); border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 16px; }
  @keyframes spin { to { transform: rotate(360deg); } }

  .loading-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 80px 0;
    color: var(--text-dim);
  }

  .alert {
    padding: 12px 16px;
    border-radius: 10px;
    font-size: 13px;
    font-weight: 600;
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
  }
  .alert-error { background: #f8d7da; color: #721c24; }
  .alert-success { background: #d4edda; color: #155724; }
  .alert-close { background: none; border: none; font-size: 20px; cursor: pointer; color: inherit; padding: 0 4px; }

  .empty-state {
    text-align: center;
    padding: 48px 24px;
    color: var(--text-dim);
  }
  .empty-state p { font-size: 14px; }

  /* Modal Styles */
  .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.4); backdrop-filter: blur(10px); z-index: 1000; display: flex; align-items: center; justify-content: center; }
  .modal-content { width: 400px; padding: 40px; text-align: center; }
  .warning-icon { width: 60px; height: 60px; background: #fff1c1; color: #856404; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 32px; font-weight: 900; margin: 0 auto 20px; }
  .modal-header-box h2 { font-size: 24px; font-weight: 800; margin-bottom: 8px; }
  .modal-header-box p { font-size: 14px; color: var(--text-dim); margin-bottom: 24px; }
  .modal-footer { display: flex; gap: 12px; }
  .btn-cancel { flex: 1; padding: 12px; border-radius: 12px; border: none; background: rgba(0,0,0,0.05); font-weight: 700; cursor: pointer; color: var(--text-main); }
  .btn-restore { flex: 1; padding: 12px; border-radius: 12px; border: none; background: #ff3b30; color: #fff; font-weight: 700; cursor: pointer; }
</style>
