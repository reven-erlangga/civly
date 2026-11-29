<script lang="ts">
  import { onMount } from "svelte";
  import {
    Archive,
    Download,
    History,
    RotateCcw,
    Server,
    ShieldCheck,
    TriangleAlert,
  } from "@lucide/svelte";
  import { t } from "$lib/utils/i18n";
  import Modal from "$lib/components/atoms/modal/Index.svelte";
  import { uiState } from "$lib/stores/ui/ui.svelte";
  import { formatDate, formatSize } from "../../shared/utils/backup-format.util";
  import { localBackupState as state } from "../stores/local-backup.stores.svelte";

  let {
    showServerLink = true,
    title = t("preferences.backupRestore"),
    desc = t("preferences.backupRestoreDesc"),
  }: { showServerLink?: boolean; title?: string; desc?: string } = $props();

  onMount(() => {
    state.loadHistory();
  });

  const serverConfigured = $derived(Boolean(uiState.serverUrl?.trim()));
</script>

<div class="backup-card glass-card">
  <div class="card-header">
    <div class="title-desc">
      <span class="label">
        <Archive size="15" />
        {title}
      </span>
      <span class="desc">{desc}</span>
    </div>
  </div>

  <div class="actions-row">
    <button
      class="primary-btn"
      type="button"
      onclick={() => state.runBackup()}
      disabled={!state.available || state.busy || state.restoring}
      title={!state.available ? t("preferences.backupOnlyDesktop") : undefined}
    >
      {#if state.busy}
        <span class="spinner"></span>
        {t("preferences.backupRunning")}
      {:else}
        <Download size="15" />
        {t("preferences.backupLocal")}
      {/if}
    </button>

    <button
      class="mini-btn"
      type="button"
      onclick={() => state.beginRestore()}
      disabled={!state.available || state.busy || state.restoring}
      title={!state.available ? t("preferences.backupOnlyDesktop") : undefined}
    >
      {#if state.restoring}
        <span class="spinner dark"></span>
        {t("preferences.restoreRunning")}
      {:else}
        <RotateCcw size="15" />
        {t("preferences.restoreFromFile")}
      {/if}
    </button>
  </div>

  <label class="option-row" class:disabled={!serverConfigured}>
    <input
      type="checkbox"
      bind:checked={state.includeServer}
      disabled={!serverConfigured || state.busy || state.restoring}
    />
    <span class="option-text">
      <span class="option-title">
        <Server size="13" />
        {t("preferences.backupIncludeServer")}
      </span>
      <span class="option-desc">
        {serverConfigured
          ? t("preferences.backupIncludeServerDesc")
          : t("preferences.backupServerUnavailable")}
      </span>
    </span>
  </label>

  {#if state.notice}
    <div class="status-msg info">{state.notice}</div>
  {/if}
  {#if !state.available}
    <div class="status-msg info">{t("preferences.backupOnlyDesktop")}</div>
  {/if}
  {#if state.error}
    <div class="status-msg error">{state.error}</div>
  {/if}

  <div class="history-block">
    <div class="history-header">
      <span class="history-title">
        <History size="13" />
        {t("preferences.backupHistory")}
      </span>
      <div class="history-actions">
        <button
          class="link-btn"
          type="button"
          onclick={() => state.loadHistory()}
          disabled={state.loadingHistory}
        >
          {t("preferences.refresh")}
        </button>
        {#if showServerLink}
          <a class="link-btn" href="/backup">
            {t("preferences.backupOpenServerPage")}
          </a>
        {/if}
      </div>
    </div>

    {#if state.loadingHistory && state.entries.length === 0}
      <p class="empty-text">{t("preferences.backupHistoryLoading")}</p>
    {:else if state.recentEntries.length === 0}
      <p class="empty-text">{t("preferences.backupHistoryEmpty")}</p>
    {:else}
      <ul class="history-list">
        {#each state.recentEntries as entry (entry.path)}
          <li class="history-item">
            <div class="history-main">
              <span class="history-name" title={entry.path}>{entry.fileName}</span>
              <span class="history-meta">
                {formatDate(entry.modifiedAt)} · {formatSize(entry.size)}
                {#if entry.isSafety}
                  · <span class="safety-tag">safety</span>
                {/if}
              </span>
            </div>
            <span class="history-icon"><ShieldCheck size="14" /></span>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</div>

<Modal
  open={state.restoreOpen}
  title={t("preferences.restoreConfirmTitle")}
  onClose={() => state.closeRestore()}
  maxWidth="520px"
>
  <div class="modal-body">
    <div class="modal-warning">
      <TriangleAlert size="18" />
      <p>{t("preferences.restoreConfirmDesc")}</p>
    </div>

    {#if state.selectedArchive}
      <div class="file-chip" title={state.selectedArchive}>
        {state.selectedArchive}
      </div>
    {/if}

    <label class="ack-row">
      <input type="checkbox" bind:checked={state.acknowledged} />
      <span>{t("preferences.restoreConfirmAck")}</span>
    </label>

    {#if state.error}
      <div class="status-msg error">{state.error}</div>
    {/if}

    <div class="modal-actions">
      <button
        class="mini-btn"
        type="button"
        onclick={() => state.closeRestore()}
        disabled={state.restoring}
      >
        {t("common.cancel")}
      </button>
      <button
        class="primary-btn danger"
        type="button"
        onclick={() => state.confirmRestore()}
        disabled={!state.acknowledged || state.restoring}
      >
        {#if state.restoring}
          <span class="spinner"></span>
          {t("preferences.restoreRunning")}
        {:else}
          <RotateCcw size="15" />
          {t("preferences.restoreConfirmAction")}
        {/if}
      </button>
    </div>
  </div>
</Modal>

<Modal
  open={state.restoreResult !== null}
  title={t("preferences.restoreDoneTitle")}
  onClose={() => {}}
  closeOnBackdrop={false}
  closeOnEscape={false}
  showCloseButton={false}
  maxWidth="520px"
>
  <div class="modal-body">
    <div class="modal-success">
      <ShieldCheck size="20" />
      <p>{t("preferences.restoreDone")}</p>
    </div>

    {#if state.restoreResult}
      <p class="safety-note">
        {t("preferences.restoreSafetySaved")}
        <span class="file-chip inline">{state.restoreResult.safetyBackupPath}</span>
      </p>
    {/if}

    <div class="modal-actions">
      <button
        class="primary-btn"
        type="button"
        onclick={() => state.restartNow()}
        disabled={state.restarting}
      >
        {#if state.restarting}
          <span class="spinner"></span>
          {t("preferences.restoreRestarting")}
        {:else}
          {t("preferences.restoreRestart")}
        {/if}
      </button>
    </div>
  </div>
</Modal>

<style>
  .backup-card {
    padding: 18px;
    border-radius: var(--radius-floating);
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
  }

  .title-desc {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .label {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: calc(14.5px * var(--text-scale));
    font-weight: 850;
    color: var(--text-main);
  }

  .desc {
    font-size: calc(12px * var(--text-scale));
    color: var(--text-dim);
    line-height: 1.4;
  }

  .actions-row {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  .primary-btn,
  .mini-btn {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    border-radius: 10px;
    font-weight: 850;
    font-size: calc(12px * var(--text-scale));
    cursor: pointer;
    transition: all 0.2s;
    white-space: nowrap;
  }

  .primary-btn {
    padding: 10px 16px;
    background: var(--accent);
    color: #fff;
    border: 1px solid var(--accent);
  }

  .primary-btn.danger {
    background: var(--color-danger);
    border-color: var(--color-danger);
  }

  .primary-btn:hover:not(:disabled),
  .mini-btn:hover:not(:disabled) {
    opacity: 0.9;
    transform: translateY(-1px);
  }

  .primary-btn:disabled,
  .mini-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
    transform: none;
  }

  .mini-btn {
    padding: 10px 14px;
    background: transparent;
    color: var(--text-main);
    border: 1px solid var(--glass-border);
  }

  .option-row {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    padding: 12px;
    border: 1px solid var(--glass-border);
    border-radius: 12px;
    background: var(--bg-card);
    cursor: pointer;
  }

  .option-row.disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }

  .option-row input {
    margin-top: 2px;
    accent-color: var(--accent);
  }

  .option-text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .option-title {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: calc(12.5px * var(--text-scale));
    font-weight: 800;
    color: var(--text-main);
  }

  .option-desc {
    font-size: calc(11.5px * var(--text-scale));
    color: var(--text-dim);
    line-height: 1.35;
  }

  .status-msg {
    padding: 10px 14px;
    border-radius: 10px;
    font-size: calc(12px * var(--text-scale));
    font-weight: 700;
    line-height: 1.4;
  }

  .status-msg.info {
    background: color-mix(in srgb, var(--accent) 8%, transparent);
    border: 1px solid color-mix(in srgb, var(--accent) 20%, transparent);
    color: var(--text-main);
  }

  .status-msg.error {
    background: color-mix(in srgb, var(--color-danger) 8%, transparent);
    border: 1px solid color-mix(in srgb, var(--color-danger) 18%, transparent);
    color: var(--color-danger);
  }

  .history-block {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-top: 12px;
    border-top: 1px solid rgba(255, 255, 255, 0.04);
  }

  .history-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .history-title {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: calc(12px * var(--text-scale));
    font-weight: 850;
    color: var(--text-main);
  }

  .history-actions {
    display: flex;
    gap: 10px;
    align-items: center;
  }

  .link-btn {
    background: none;
    border: none;
    padding: 0;
    color: var(--accent);
    font-size: calc(11.5px * var(--text-scale));
    font-weight: 750;
    text-decoration: underline;
    cursor: pointer;
  }

  .link-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .empty-text {
    margin: 0;
    font-size: calc(11.5px * var(--text-scale));
    color: var(--text-dim);
  }

  .history-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .history-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    padding: 8px 10px;
    border-radius: 10px;
    background: var(--bg-card);
    border: 1px solid var(--glass-border);
  }

  .history-main {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .history-name {
    font-size: calc(11.5px * var(--text-scale));
    font-weight: 800;
    color: var(--text-main);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .history-meta {
    font-size: calc(10.5px * var(--text-scale));
    color: var(--text-dim);
  }

  .safety-tag {
    color: var(--color-warning);
    font-weight: 800;
  }

  .history-icon {
    color: var(--color-success);
    flex-shrink: 0;
  }

  .spinner {
    width: 13px;
    height: 13px;
    border: 2px solid rgba(255, 255, 255, 0.35);
    border-top-color: #fff;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }

  .spinner.dark {
    border-color: color-mix(in srgb, var(--text-main) 25%, transparent);
    border-top-color: var(--text-main);
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  .modal-body {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .modal-warning,
  .modal-success {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    padding: 12px 14px;
    border-radius: 12px;
    line-height: 1.45;
  }

  .modal-warning {
    background: color-mix(in srgb, var(--color-danger) 8%, transparent);
    border: 1px solid color-mix(in srgb, var(--color-danger) 18%, transparent);
    color: var(--color-danger);
  }

  .modal-success {
    background: color-mix(in srgb, var(--color-success) 8%, transparent);
    border: 1px solid color-mix(in srgb, var(--color-success) 18%, transparent);
    color: var(--color-success);
  }

  .modal-warning p,
  .modal-success p {
    margin: 0;
    font-size: calc(12.5px * var(--text-scale));
    font-weight: 650;
  }

  .file-chip {
    padding: 8px 10px;
    border-radius: 8px;
    background: var(--bg-card);
    border: 1px solid var(--glass-border);
    font-size: calc(11px * var(--text-scale));
    font-family: var(--font-mono, monospace);
    color: var(--text-dim);
    overflow-wrap: anywhere;
  }

  .file-chip.inline {
    display: inline-block;
    margin-top: 4px;
  }

  .ack-row {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    font-size: calc(12px * var(--text-scale));
    color: var(--text-main);
    line-height: 1.4;
    cursor: pointer;
  }

  .ack-row input {
    margin-top: 2px;
    accent-color: var(--color-danger);
  }

  .safety-note {
    margin: 0;
    font-size: calc(11.5px * var(--text-scale));
    color: var(--text-dim);
    line-height: 1.4;
  }

  .modal-actions {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    flex-wrap: wrap;
  }
</style>
