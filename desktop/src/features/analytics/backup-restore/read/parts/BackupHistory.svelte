<script lang="ts">
  import { onMount } from "svelte";
  import { fade, fly, scale } from "svelte/transition";
  import { Download, Trash2, RefreshCw, Cloud } from "@lucide/svelte";
  import { createBackupStore } from "../stores/backup.stores";
  import { t } from "$lib/utils/i18n";
  import { StatCard } from "$lib/components/molecules";
  import { Skeleton } from "$lib/components/atoms";
  import TriggerBackup from "../../backup/Index.svelte";
  import RestoreBackup from "../../restore/Index.svelte";
  import DeleteBackup from "../../remove/Index.svelte";
  import LocalBackupCard from "../../local/parts/LocalBackupCard.svelte";
  import { openConfirmRestore } from "../../restore/stores/restore-backup.stores";
  import { openConfirmDelete } from "../../remove/stores/delete-backup.stores";
  import { getStatusClass, formatDate, formatSize } from "../../shared/utils/backup-format.util";
  import { uiState } from "$lib/stores/ui/ui.svelte";

  const backupStore = createBackupStore();
  const serverConfigured = $derived(Boolean(uiState.serverUrl?.trim()));

  let {
    filteredBackups,
    searchQuery,
    storageUsed,
    isLoading,
    message,
    status,
    autoBackupStatus,
    setSearchQuery,
    loadBackups,
    dismissAlert,
  } = $derived(backupStore);

  onMount(() => {
    loadBackups();
  });
</script>

{#if $isLoading && $filteredBackups.length === 0}
  <div class="skeleton-state" aria-busy="true" aria-label={t('backup.loadingDesc')}>
    {#each Array(5) as _}
      <div class="skeleton-row">
        <Skeleton variant="circle" class="h-10 w-10 shrink-0" />
        <div class="flex-1 flex flex-col gap-2">
          <Skeleton variant="text" class="w-1/3" />
          <Skeleton variant="text" class="w-2/3" />
        </div>
      </div>
    {/each}
  </div>
{:else}
  <div class="page-header">
    <div class="header-left">
      <h1>{t('backup.title')}</h1>
      <p>{t('backup.manageSnapshots')}</p>
    </div>
  </div>

  <!-- Local backup (.7z on disk): works with or without a backend. -->
  <div class="local-section">
    <LocalBackupCard
      showServerLink={false}
      title={t('backup.localTitle')}
      desc={t('backup.localDesc')}
    />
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

  <section class="server-section">
    <div class="section-head">
      <div class="section-title">
        <h3>{t('backup.serverSection')}</h3>
        <p>{t('backup.serverSectionDesc')}</p>
      </div>
      <div class="section-actions">
        <button class="btn-refresh" onclick={() => loadBackups()} title={t('backup.refreshTitle')}>
          <RefreshCw size="16" />
        </button>
        <TriggerBackup
          disabled={!serverConfigured}
          title={!serverConfigured ? t('backup.serverNotConfiguredShort') : undefined}
        />
      </div>
    </div>

    {#if !serverConfigured}
      <div class="server-note">{t('backup.serverNotConfigured')}</div>
    {/if}

    <div class="backup-grid">
      <!-- Stats Section -->
      <div class="stats-row">
        <StatCard
          label={t('backup.totalSnapshots')}
          value={String($filteredBackups.length)}
          desc={`${t('backup.lastCreated')} ${$filteredBackups.length > 0 ? formatDate($filteredBackups[0].createdAt) : t('backup.never')}`}
        />
        <StatCard
          label={t('backup.storageUsed')}
          value={$storageUsed}
          desc={t('backup.backupFiles')}
        />
        <StatCard
          label={t('backup.autoBackup')}
          value={$autoBackupStatus.enabled ? t('backup.autoBackupEnabled') : t('backup.autoBackupNA')}
          desc={$autoBackupStatus.enabled ? `${$autoBackupStatus.count} ${t('backup.autoBackupCount')}` : t('backup.manualMode')}
          color={$autoBackupStatus.enabled ? "var(--color-success)" : "var(--text-main)"}
        />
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
                    onclick={() => openConfirmRestore(backup)}
                    disabled={backup.status !== "success"}
                  >
                    {t('backup.restore')}
                  </button>
                  <button
                    class="action-btn icon danger"
                    onclick={() => openConfirmDelete(backup)}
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
  </section>
{/if}

<RestoreBackup />
<DeleteBackup />

<style>
  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 32px;
  }

  h1 { font-size: calc(24px*var(--text-scale)); font-weight: 900; letter-spacing: -0.02em; margin-bottom: 4px; }
  p { color: var(--text-dim); font-size: calc(13px*var(--text-scale)); }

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
    box-shadow: var(--shadow-accent-lg);
    transition: all 0.3s;
  }
  .btn-primary:hover:not(:disabled) { transform: translateY(-2px); box-shadow: var(--shadow-accent-xl); }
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
  .card-header h3 { font-size: calc(18px*var(--text-scale)); font-weight: 700; }

  .search-input {
    background: rgba(0,0,0,0.05);
    border: none;
    padding: 8px 16px;
    border-radius: 8px;
    font-size: calc(13px*var(--text-scale));
    width: 240px;
    outline: none;
    color: var(--text-main);
  }

  .table-container { width: 100%; overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; text-align: left; }
  th { padding: 16px 24px; font-size: calc(11px*var(--text-scale)); font-weight: 800; text-transform: uppercase; color: var(--text-dim); background: rgba(0,0,0,0.02); }
  td { padding: 16px 24px; font-size: calc(14px*var(--text-scale)); border-bottom: 1px solid var(--glass-border); }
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
    font-size: calc(10px*var(--text-scale));
    font-weight: 700;
    background: var(--accent-dim);
    color: var(--accent);
    white-space: nowrap;
  }

  .badge { padding: 4px 10px; border-radius: 6px; font-size: calc(11px*var(--text-scale)); font-weight: 700; }
  .badge-success { background: #d4edda; color: #155724; }
  .badge-danger { background: #f8d7da; color: #721c24; }
  .badge-warning { background: #fff3cd; color: #856404; }

  .actions { display: flex; gap: 8px; }
  .action-btn { padding: 6px 12px; border-radius: 6px; font-size: calc(12px*var(--text-scale)); font-weight: 700; border: none; cursor: pointer; transition: all 0.2s; }
  .action-btn.restore { background: var(--accent); color: #fff; }
  .action-btn.restore:disabled { opacity: 0.5; cursor: not-allowed; }
  .action-btn.icon { width: 32px; height: 32px; padding: 0; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.05); color: var(--text-dim); }
  .action-btn.icon.danger { background: color-mix(in srgb, var(--color-danger) 8%, transparent); color: var(--color-danger); }
  .action-btn.icon.danger:hover { background: color-mix(in srgb, var(--color-danger) 15%, transparent); }

  .spinner { width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.8s linear infinite; }
  .skeleton-state { display: flex; flex-direction: column; gap: 18px; padding: 32px 0; }
  .skeleton-row { display: flex; align-items: center; gap: 14px; }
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
    font-size: calc(13px*var(--text-scale));
    font-weight: 600;
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
  }
  .alert-error { background: #f8d7da; color: #721c24; }
  .alert-success { background: #d4edda; color: #155724; }
  .alert-close { background: none; border: none; font-size: calc(20px*var(--text-scale)); cursor: pointer; color: inherit; padding: 0 4px; }

  .local-section { margin-bottom: 24px; }

  .server-section { display: flex; flex-direction: column; gap: 16px; }

  .section-head {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 12px;
    flex-wrap: wrap;
  }

  .section-title h3 {
    font-size: calc(15px*var(--text-scale));
    font-weight: 900;
    margin: 0;
  }

  .section-title p {
    margin: 2px 0 0;
    color: var(--text-dim);
    font-size: calc(12px*var(--text-scale));
  }

  .section-actions { display: flex; gap: 10px; align-items: center; }

  .server-note {
    padding: 14px 16px;
    border-radius: 12px;
    background: rgba(94, 92, 230, 0.06);
    border: 1px dashed var(--glass-border);
    color: var(--text-dim);
    font-size: calc(12.5px*var(--text-scale));
    font-weight: 600;
  }

  .empty-state {
    text-align: center;
    padding: 48px 24px;
    color: var(--text-dim);
  }
  .empty-state p { font-size: calc(14px*var(--text-scale)); }

</style>
