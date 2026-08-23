<script lang="ts">
    import { onMount } from "svelte";
    import { fade, fly } from "svelte/transition";
    import { Trash2, RotateCcw, Box, Wrench, Calendar, FileText } from "@lucide/svelte";
    import { t } from "$lib/utils/i18n";
    import { uiState } from "$lib/stores/ui.svelte";
    import { askConfirm } from "$lib/stores/confirm.stores.svelte";
    import { trashStore } from "../stores/trash.stores";
    import { fetchTrashItems, restoreItem, permanentDelete } from "../services/trash.service";
    import type { TrashItem } from "../types/trash.type";

    let deletedItems = $state<TrashItem[]>([]);
    let busy = $state(false);

    onMount(async () => {
        await loadTrash();
    });

    async function loadTrash() {
        trashStore.setLoading(true);
        trashStore.setError(null);
        try {
            const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
            const items = await fetchTrashItems(serverUrl);
            deletedItems = items;
            trashStore.setItems(items);
        } catch (e: any) {
            trashStore.setError(e?.message || "Gagal memuat item trash.");
        } finally {
            trashStore.setLoading(false);
        }
    }

    async function handleRestore(id: string) {
        busy = true;
        try {
            const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
            await restoreItem(serverUrl, id);
            deletedItems = deletedItems.filter((item) => item.id !== id);
            trashStore.removeItem(id);
        } catch (e: any) {
            trashStore.setError(e?.message || "Gagal memulihkan item.");
        } finally {
            busy = false;
        }
    }

    async function handlePermanentDelete(id: string) {
        if (!(await askConfirm(t('trash.confirmPermanentDelete')))) return;
        busy = true;
        try {
            const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
            await permanentDelete(serverUrl, id);
            deletedItems = deletedItems.filter((item) => item.id !== id);
            trashStore.removeItem(id);
        } catch (e: any) {
            trashStore.setError(e?.message || "Gagal menghapus item.");
        } finally {
            busy = false;
        }
    }

    function emptyTrash() {
        deletedItems.forEach((item) => handlePermanentDelete(item.id));
    }

    function typeIcon(type: string) {
        if (type === 'procurement' || type === 'project' || type === 'banner') return Box;
        if (type === 'ticket') return Wrench;
        if (type === 'event') return Calendar;
        return FileText;
    }

    function typeLabel(type: string) {
        if (type === 'procurement') return t('trash.asset');
        if (type === 'project') return "Pengadaan";
        if (type === 'banner') return "Banner";
        if (type === 'ticket') return t('trash.event');
        return t('trash.file');
    }
</script>

<div class="page-header">
    <div class="header-left">
        <h1>{t('trash.title')}</h1>
        <p>{t('trash.subtitle')}</p>
    </div>
    <div class="header-actions">
        <button class="btn-empty" onclick={emptyTrash} disabled={deletedItems.length === 0}>
            <Trash2 size="16" />
            {t('trash.emptyTrash')}
        </button>
    </div>
</div>

<div class="trash-container glass-card">
    {#if deletedItems.length === 0}
        <div class="empty-state" in:fade>
            <div class="empty-icon">
                <Trash2 size="64" />
            </div>
            <h3>{t('trash.emptyTitle')}</h3>
            <p>{t('trash.emptyDesc')}</p>
        </div>
    {:else}
        <div class="table-wrapper">
            <table>
                <thead>
                    <tr>
                        <th>{t('trash.itemName')}</th>
                        <th>{t('trash.type')}</th>
                        <th>{t('trash.deletedDate')}</th>
                        <th class="right-align">{t('trash.actions')}</th>
                    </tr>
                </thead>
                <tbody>
                    {#each deletedItems as item, i (item.id)}
                        <tr in:fly={{ x: -20, delay: i * 50 }} out:fade>
                            <td>
                                <div class="item-cell">
                                    <div class="type-icon {item.type.toLowerCase()}">
                                        {#each { length: 1 } as _}
                                            {@const Icon = typeIcon(item.type)}
                                            <Icon size="16" />
                                        {/each}
                                    </div>
                                    <span class="name">{item.name}</span>
                                </div>
                            </td>
                            <td><span class="type-badge">{typeLabel(item.type)}</span></td>
                            <td>{new Date(item.deletedAt).toLocaleString("id-ID")}</td>
                            <td class="actions right-align">
                                <button class="action-btn restore" disabled={busy} onclick={() => handleRestore(item.id)}>
                                    <RotateCcw size="13" />
                                    {t('trash.restore')}
                                </button>
                                <button class="action-btn delete" disabled={busy} onclick={() => handlePermanentDelete(item.id)} aria-label="Delete permanently">
                                    <Trash2 size="14" />
                                </button>
                            </td>
                        </tr>
                    {/each}
                </tbody>
            </table>
        </div>
    {/if}
</div>

<style>
    .page-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 32px; }
    h1 { font-size: calc(24px*var(--text-scale)); font-weight: 900; letter-spacing: -0.02em; margin-bottom: 6px; }
    p { color: var(--text-dim); font-size: calc(13px*var(--text-scale)); }

    .btn-empty {
        background: transparent;
        color: var(--color-danger);
        border: 1px solid color-mix(in srgb, var(--color-danger) 20%, transparent);
        padding: 10px 20px;
        border-radius: 12px;
        font-size: calc(13px*var(--text-scale));
        font-weight: 700;
        display: flex;
        align-items: center;
        gap: 8px;
        transition: all 0.2s;
    }
    .btn-empty:hover:not(:disabled) { background: var(--color-danger); color: #fff; }
    .btn-empty:disabled { opacity: 0.5; cursor: not-allowed; border-color: var(--glass-border); color: var(--text-dim); }

    .trash-container { padding: 0; min-height: 400px; display: flex; flex-direction: column; overflow: hidden; }
    
    .empty-state { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 60px; text-align: center; }
    .empty-icon { color: var(--text-muted); opacity: 0.2; margin-bottom: 24px; }
    .empty-state h3 { font-size: calc(18px*var(--text-scale)); font-weight: 700; margin-bottom: 8px; }
    .empty-state p { color: var(--text-muted); }

    .table-wrapper { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; text-align: left; }
    th { padding: 20px 24px; font-size: calc(11px*var(--text-scale)); font-weight: 800; text-transform: uppercase; color: var(--text-dim); border-bottom: 1px solid var(--glass-border); letter-spacing: 0.05em; }
    td { padding: 20px 24px; font-size: calc(14px*var(--text-scale)); border-bottom: 1px solid var(--glass-border); color: var(--text-main); }
    tr:hover td { background: rgba(0,0,0,0.01); }

    .item-cell { display: flex; align-items: center; gap: 14px; }
    .type-icon { width: 32px; height: 32px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: calc(14px*var(--text-scale)); background: rgba(0,0,0,0.05); }
    .type-icon.asset { background: var(--accent-dim); color: var(--accent-bright); }
    .type-icon.maintenance { background: color-mix(in srgb, var(--color-warning) 10%, transparent); color: var(--color-warning); }
    .type-icon.event { background: color-mix(in srgb, var(--color-success) 10%, transparent); color: var(--color-success); }
    .type-icon.file { background: rgba(94, 92, 230, 0.1); color: #5e5ce6; }
    
    .name { font-weight: 700; }
    .type-badge { font-size: calc(10px*var(--text-scale)); font-weight: 800; text-transform: uppercase; padding: 4px 8px; background: rgba(0,0,0,0.04); border-radius: 6px; color: var(--text-dim); }

    .right-align { text-align: right; }
    .actions { display: flex; gap: 8px; justify-content: flex-end; }
    
    .action-btn { height: 34px; padding: 0 14px; border-radius: 10px; font-size: calc(12px*var(--text-scale)); font-weight: 700; border: none; cursor: pointer; transition: all 0.2s; display: inline-flex; align-items: center; gap: 6px; }
    .action-btn.restore { background: var(--accent-dim); color: var(--accent); }
    .action-btn.restore:hover { background: var(--accent); color: #fff; }
    .action-btn.delete { width: 34px; padding: 0; background: rgba(0,0,0,0.04); color: var(--text-dim); display: inline-flex; align-items: center; justify-content: center; }
    .action-btn.delete:hover { background: var(--color-danger); color: #fff; }
</style>
