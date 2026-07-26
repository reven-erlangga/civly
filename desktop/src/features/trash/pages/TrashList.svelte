<script lang="ts">
    import { fade, fly } from "svelte/transition";
    import { Trash2 } from "@lucide/svelte";

    let deletedItems = $state([
        { id: 101, name: "Old Laptop - MacBook Pro 2018", type: "Asset", deletedDate: "2024-05-04 10:20", size: "N/A" },
        { id: 205, name: "Q1 Server Maintenance Log", type: "Maintenance", deletedDate: "2024-05-03 16:45", size: "1.2 MB" },
        { id: 308, name: "Team Sync Meeting", type: "Event", deletedDate: "2024-05-02 09:00", size: "N/A" },
        { id: 412, name: "Deprecated User List.csv", type: "File", deletedDate: "2024-04-30 14:12", size: "4.5 MB" }
    ]);

    function restoreItem(id: number) {
        deletedItems = deletedItems.filter(item => item.id !== id);
    }

    function permanentDelete(id: number) {
        deletedItems = deletedItems.filter(item => item.id !== id);
    }

    function emptyTrash() {
        deletedItems = [];
    }
</script>

<div class="page-header">
    <div class="header-left">
        <h1>Recycle Bin</h1>
        <p>Items here can be restored within 30 days before being permanently deleted.</p>
    </div>
    <div class="header-actions">
        <button class="btn-empty" onclick={emptyTrash} disabled={deletedItems.length === 0}>
            <Trash2 size="16" />
            Empty Trash
        </button>
    </div>
</div>

<div class="trash-container glass-card">
    {#if deletedItems.length === 0}
        <div class="empty-state" in:fade>
            <div class="empty-icon">
                <Trash2 size="64" />
            </div>
            <h3>Your trash is empty</h3>
            <p>Deleted items will appear here for 30 days.</p>
        </div>
    {:else}
        <div class="table-wrapper">
            <table>
                <thead>
                    <tr>
                        <th>Item Name</th>
                        <th>Type</th>
                        <th>Deleted Date</th>
                        <th>Size</th>
                        <th class="right-align">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {#each deletedItems as item, i (item.id)}
                        <tr in:fly={{ x: -20, delay: i * 50 }} out:fade>
                            <td>
                                <div class="item-cell">
                                    <div class="type-icon {item.type.toLowerCase()}">
                                        {#if item.type === 'Asset'}💎{/if}
                                        {#if item.type === 'Maintenance'}🛠{/if}
                                        {#if item.type === 'Event'}📅{/if}
                                        {#if item.type === 'File'}📄{/if}
                                    </div>
                                    <span class="name">{item.name}</span>
                                </div>
                            </td>
                            <td><span class="type-badge">{item.type}</span></td>
                            <td>{item.deletedDate}</td>
                            <td>{item.size}</td>
                            <td class="actions right-align">
                                <button class="action-btn restore" onclick={() => restoreItem(item.id)}>Restore</button>
                                <button class="action-btn delete" onclick={() => permanentDelete(item.id)} aria-label="Delete permanently">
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
    h1 { font-size: 24px; font-weight: 900; letter-spacing: -0.02em; margin-bottom: 6px; }
    p { color: var(--text-dim); font-size: 13px; }

    .btn-empty {
        background: transparent;
        color: #ff3b30;
        border: 1px solid rgba(255, 59, 48, 0.2);
        padding: 10px 20px;
        border-radius: 12px;
        font-size: 13px;
        font-weight: 700;
        display: flex;
        align-items: center;
        gap: 8px;
        transition: all 0.2s;
    }
    .btn-empty:hover:not(:disabled) { background: #ff3b30; color: #fff; }
    .btn-empty:disabled { opacity: 0.5; cursor: not-allowed; border-color: var(--glass-border); color: var(--text-dim); }

    .trash-container { padding: 0; min-height: 400px; display: flex; flex-direction: column; overflow: hidden; }
    
    .empty-state { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 60px; text-align: center; }
    .empty-icon { color: var(--text-muted); opacity: 0.2; margin-bottom: 24px; }
    .empty-state h3 { font-size: 18px; font-weight: 700; margin-bottom: 8px; }
    .empty-state p { color: var(--text-muted); }

    .table-wrapper { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; text-align: left; }
    th { padding: 20px 24px; font-size: 11px; font-weight: 800; text-transform: uppercase; color: var(--text-dim); border-bottom: 1px solid var(--glass-border); letter-spacing: 0.05em; }
    td { padding: 20px 24px; font-size: 14px; border-bottom: 1px solid var(--glass-border); color: var(--text-main); }
    tr:hover td { background: rgba(0,0,0,0.01); }

    .item-cell { display: flex; align-items: center; gap: 14px; }
    .type-icon { width: 32px; height: 32px; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 14px; background: rgba(0,0,0,0.05); }
    .type-icon.asset { background: rgba(0, 122, 255, 0.1); }
    .type-icon.maintenance { background: rgba(255, 159, 10, 0.1); }
    .type-icon.event { background: rgba(50, 215, 75, 0.1); }
    
    .name { font-weight: 700; }
    .type-badge { font-size: 10px; font-weight: 800; text-transform: uppercase; padding: 4px 8px; background: rgba(0,0,0,0.04); border-radius: 6px; color: var(--text-dim); }

    .right-align { text-align: right; }
    .actions { display: flex; gap: 8px; justify-content: flex-end; }
    
    .action-btn { height: 34px; padding: 0 14px; border-radius: 10px; font-size: 12px; font-weight: 700; border: none; cursor: pointer; transition: all 0.2s; }
    .action-btn.restore { background: var(--accent-dim); color: var(--accent); }
    .action-btn.restore:hover { background: var(--accent); color: #fff; }
    .action-btn.delete { width: 34px; padding: 0; background: rgba(0,0,0,0.04); color: var(--text-dim); display: flex; align-items: center; justify-content: center; }
    .action-btn.delete:hover { background: #ff3b30; color: #fff; }
</style>
