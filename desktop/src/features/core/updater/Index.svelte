<script lang="ts">
  import { onMount } from "svelte";
  import { fade, scale } from "svelte/transition";
  import { Download, RefreshCw, CheckCircle2, X, AlertCircle } from "@lucide/svelte";
  import { updaterStore } from "./stores/updater.stores";
  import { t } from "$lib/utils/i18n";

  const { current, checkForUpdates, downloadAndInstall, modalOpen, openModal, closeModal } = updaterStore;

  // inline: compact badge (Preferences card & status bar).
  // badgeOnly: badge saja, tanpa modal & tanpa auto-check (status bar bawah).
  // modalOnly: modal saja, tanpa badge (instance global di layout).
  let { inline = false, badgeOnly = false, modalOnly = false }: { inline?: boolean; badgeOnly?: boolean; modalOnly?: boolean } = $props();

  onMount(() => {
    if (badgeOnly) return;
    // Auto-check for updates shortly after app launch.
    const timer = setTimeout(() => {
      checkForUpdates();
    }, 4000);
    return () => clearTimeout(timer);
  });

  const version = $derived($current.status === "available" ? $current.update.version : "");
  const progress = $derived(
    $current.status === "downloading"
      ? Math.round(($current.progress / Math.max($current.total, 1)) * 100)
      : 0,
  );

  function open() {
    openModal();
  }

  function close() {
    closeModal();
  }
</script>

{#if $current.status === "available" && !$modalOpen && !modalOnly}
  <button
    class="update-badge"
    class:update-badge-inline={inline || badgeOnly}
    onclick={open}
    title={t('updater.availableTitle')}
  >
    <Download size="16" />
    <span>{t('updater.updateAvailable')}</span>
  </button>
{/if}

{#if $modalOpen && !badgeOnly}
  <div
    class="overlay"
    transition:fade
    onclick={close}
    onkeydown={(e) => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') close(); }}
    tabindex="-1"
    role="presentation"
  >
    <div
      class="modal glass-card"
      transition:scale={{ start: 0.95 }}
      onclick={(e) => e.stopPropagation()}
      onkeydown={(e) => e.stopPropagation()}
      role="dialog"
      aria-modal="true"
      tabindex="0"
    >
      <div class="header">
        <div class="title">
          <span class="spin-wrap {($current.status === 'checking') ? 'spin' : ''}">
            <RefreshCw size="18" />
          </span>
          <h3>{t('updater.title')}</h3>
        </div>
        <button class="close" onclick={close} aria-label="Close"><X size="16" /></button>
      </div>

      <div class="body">
        {#if $current.status === "checking"}
          <p>{t('updater.checking')}</p>
        {:else if $current.status === "up-to-date"}
          <div class="result success">
            <CheckCircle2 size="24" />
            <p>{t('updater.upToDate')}</p>
          </div>
        {:else if $current.status === "available"}
          <div class="result">
            <p class="lead">{t('updater.availableTitle')}</p>
            <p class="version">{t('updater.newVersion', { version })}</p>
            <button class="btn-download" onclick={downloadAndInstall}>
              <Download size="16" />
              {t('updater.downloadInstall')}
            </button>
          </div>
        {:else if $current.status === "downloading"}
          <div class="result">
            <p>{t('updater.downloading')} {progress}%</p>
            <div class="progress"><div class="bar" style="width: {progress}%"></div></div>
          </div>
        {:else if $current.status === "downloaded"}
          <div class="result"><p>{t('updater.downloaded')}</p></div>
        {:else if $current.status === "installing"}
          <div class="result"><p>{t('updater.installing')}</p></div>
        {:else if $current.status === "error"}
          <div class="result error">
            <AlertCircle size="24" />
            <p>{$current.message}</p>
          </div>
        {/if}
      </div>

      {#if $current.status === "error" || $current.status === "up-to-date"}
        <div class="footer">
          <button class="btn-close" onclick={close}>{t('common.close')}</button>
        </div>
      {/if}
    </div>
  </div>
{/if}

<style>
  .update-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 12px;
    border-radius: 10px;
    border: none;
    font-size: calc(12px*var(--text-scale));
    font-weight: 700;
    cursor: pointer;
    transition: all 0.2s;
  }
  .update-badge { background: var(--accent-dim); color: var(--accent); }
  .update-badge:hover { background: color-mix(in srgb, var(--accent) 18%, transparent); }
  .update-badge.update-badge-inline { font-size: calc(11px*var(--text-scale)); padding: 6px 10px; }

  .overlay {
    position: fixed; inset: 0; background: rgba(0,0,0,0.4);
    backdrop-filter: blur(10px); z-index: 1100;
    display: flex; align-items: center; justify-content: center;
    border: none; padding: 0; width: 100%; font: inherit; cursor: pointer;
  }
  .modal { width: 400px; padding: 28px; }
  .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
  .title { display: flex; align-items: center; gap: 8px; }
  .title h3 { font-size: calc(18px*var(--text-scale)); font-weight: 800; margin: 0; }
  .spin { animation: spin 0.8s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  .close { background: none; border: none; cursor: pointer; color: var(--text-dim); }
  .body { min-height: 80px; display: flex; align-items: center; justify-content: center; }
  .result { text-align: center; display: flex; flex-direction: column; align-items: center; gap: 8px; }
  .result.success { color: var(--color-success); }
  .result.error { color: var(--color-danger); }
  .lead { font-weight: 700; color: var(--text-main); }
  .version { color: var(--text-dim); font-size: calc(13px*var(--text-scale)); }
  .btn-download {
    margin-top: 8px; display: inline-flex; align-items: center; gap: 8px;
    padding: 10px 20px; border-radius: 10px; border: none;
    background: var(--accent); color: #fff; font-weight: 700; cursor: pointer;
  }
  .progress { width: 100%; height: 8px; background: rgba(0,0,0,0.08); border-radius: 6px; overflow: hidden; margin-top: 8px; }
  .bar { height: 100%; background: var(--accent); transition: width 0.2s; }
  .footer { display: flex; justify-content: flex-end; margin-top: 16px; }
  .btn-close { padding: 8px 16px; border-radius: 8px; border: none; background: rgba(0,0,0,0.05); font-weight: 700; cursor: pointer; color: var(--text-main); }
</style>
