<script lang="ts">
    import { fade, fly, scale } from "svelte/transition";
    import { Upload, Download, Trash2 } from "@lucide/svelte";

    type BackupType = "Automatic" | "Manual" | "Scheduled";
    type Backup = {
        id: number;
        name: string;
        date: string;
        size: string;
        type: BackupType;
    };

    let backups = $state<Backup[]>([
        { id: 1, name: "Full System Snapshot", date: "2024-05-01 14:30", size: "14.2 MB", type: "Automatic" },
        { id: 2, name: "Before Q2 Update", date: "2024-04-15 09:12", size: "12.8 MB", type: "Manual" },
        { id: 3, name: "Weekly Database Sync", date: "2024-04-08 00:00", size: "11.5 MB", type: "Scheduled" }
    ]);

    let isCreating = $state(false);
    let showRestoreModal = $state(false);
    let selectedBackup = $state<Backup | null>(null);
    let searchQuery = $state("");

    const filteredBackups = $derived.by(() => {
        const query = searchQuery.toLowerCase().trim();
        if (!query) return backups;
        return backups.filter(b => b.name.toLowerCase().includes(query));
    });

    function createBackup() {
        isCreating = true;
        setTimeout(() => {
            const newBackup: Backup = {
                id: Date.now(),
                name: `Manual Backup ${backups.length + 1}`,
                date: new Date().toLocaleDateString('id-ID', {
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit'
                }).replace(/\./g, ':'),
                size: "15.4 MB",
                type: "Manual"
            };
            backups = [newBackup, ...backups];
            isCreating = false;
        }, 2000);
    }

    function initiateRestore(backup: Backup) {
        selectedBackup = backup;
        showRestoreModal = true;
    }
</script>

<div class="page-header">
    <div class="header-left">
        <h1>Backup & Recovery</h1>
        <p>Manage system snapshots and restore data to previous states.</p>
    </div>
    <button class="btn-primary" onclick={createBackup} disabled={isCreating}>
        {#if isCreating}
            <div class="spinner"></div> Creating Snapshot...
        {:else}
            <Upload size="18" />
            Create New Snapshot
        {/if}
    </button>
</div>

<div class="backup-grid">
    <!-- Stats Section -->
    <div class="stats-row">
        <div class="stat-card glass-card">
            <span class="label">Total Snapshots</span>
            <span class="value">{backups.length}</span>
            <span class="subtext">Last created today</span>
        </div>
        <div class="stat-card glass-card">
            <span class="label">Storage Used</span>
            <span class="value">38.5 MB</span>
            <span class="subtext">2% of total quota</span>
        </div>
        <div class="stat-card glass-card">
            <span class="label">Auto-Backup</span>
            <span class="value success">Enabled</span>
            <span class="subtext">Next run at 00:00</span>
        </div>
    </div>

    <!-- Main History Table -->
    <div class="history-card glass-card">
        <div class="card-header">
            <h3>Snapshot History</h3>
            <div class="filters">
                <input type="text" placeholder="Search backups..." class="search-input" bind:value={searchQuery} />
            </div>
        </div>
        <div class="table-container">
            <table>
                <thead>
                    <tr>
                        <th>Snapshot Name</th>
                        <th>Created Date</th>
                        <th>Size</th>
                        <th>Type</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {#each filteredBackups as backup, i (backup.id)}
                        <tr in:fly={{ y: 20, delay: i * 50 }}>
                            <td>
                                <div class="name-cell">
                                    <div class="icon-bg">
                                        <Download size="14" />
                                    </div>
                                    <span class="name">{backup.name}</span>
                                </div>
                            </td>
                            <td>{backup.date}</td>
                            <td>{backup.size}</td>
                            <td><span class="badge" class:manual={backup.type === 'Manual'}>{backup.type}</span></td>
                            <td class="actions">
                                <button class="action-btn restore" onclick={() => initiateRestore(backup)}>Restore</button>
                                <button class="action-btn icon" aria-label="Download backup">
                                    <Download size="16" />
                                </button>
                                <button class="action-btn icon danger" onclick={() => backups = backups.filter(b => b.id !== backup.id)} aria-label="Delete backup">
                                    <Trash2 size="16" />
                                </button>
                            </td>
                        </tr>
                    {/each}
                </tbody>
            </table>
        </div>
    </div>
</div>

{#if showRestoreModal}
    <div class="modal-overlay" transition:fade onclick={() => showRestoreModal = false} role="presentation">
        <div class="modal-content glass-card" transition:scale={{ start: 0.95 }} onclick={e => e.stopPropagation()} onkeydown={e => e.stopPropagation()} role="dialog" aria-modal="true" tabindex="0">
            <div class="modal-header-box">
                <div class="warning-icon">!</div>
                <h2>Restore Snapshot?</h2>
                <p>You are about to restore <strong>{selectedBackup?.name}</strong>. This will overwrite current data.</p>
            </div>
            <div class="modal-footer">
                <button class="btn-cancel" onclick={() => showRestoreModal = false}>Cancel</button>
                <button class="btn-restore" onclick={() => showRestoreModal = false}>Confirm Restore</button>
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

    .badge { padding: 4px 10px; border-radius: 6px; font-size: 11px; font-weight: 700; background: rgba(0,0,0,0.05); color: var(--text-dim); }
    .badge.manual { background: #fff1c1; color: #856404; }

    .actions { display: flex; gap: 8px; }
    .action-btn { padding: 6px 12px; border-radius: 6px; font-size: 12px; font-weight: 700; border: none; cursor: pointer; transition: all 0.2s; }
    .action-btn.restore { background: var(--accent); color: #fff; }
    .action-btn.icon { width: 32px; height: 32px; padding: 0; display: flex; align-items: center; justify-content: center; background: rgba(0,0,0,0.05); color: var(--text-dim); }
    .action-btn.icon.danger:hover { background: #ff3b30; color: #fff; }

    .spinner { width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff; border-radius: 50%; animation: spin 0.8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }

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
