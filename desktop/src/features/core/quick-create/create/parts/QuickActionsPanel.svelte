<script lang="ts">
    import { uiState } from "$lib/stores/ui.svelte";
    import { tabsState } from "$lib/stores/tabs.svelte";
    import { fade, fly } from "svelte/transition";
    import { X, Plus, Upload, Shield } from "@lucide/svelte";

    function openCompanies() {
        tabsState.openTab("companies", "Companies", "/companies", "m-box");
        uiState.closeQuickActions();
    }
</script>

<aside class="quick-actions-container">
    <div class="panel-flat">
        <div class="panel-header">
            <h3 class="title">Quick Actions</h3>
            <button class="close-panel-btn" onclick={() => uiState.closeQuickActions()} aria-label="Close">
                <X size="18" />
            </button>
        </div>

        <div class="panel-content">
            <div class="action-grid">
                <button class="action-card primary" onclick={openCompanies}>
                    <div class="icon-wrap">
                        <Plus size="24" />
                    </div>
                    <div class="meta">
                        <span class="label">Add Asset</span>
                        <span class="sub">Register new item</span>
                    </div>
                </button>

                <button class="action-card" onclick={openCompanies}>
                    <div class="icon-wrap">
                        <Upload size="24" />
                    </div>
                    <div class="meta">
                        <span class="label">Bulk Import</span>
                        <span class="sub">CSV or Excel</span>
                    </div>
                </button>

                <button class="action-card" onclick={openCompanies}>
                    <div class="icon-wrap">
                        <Shield size="24" />
                    </div>
                    <div class="meta">
                        <span class="label">Audit Scan</span>
                        <span class="sub">Verify integrity</span>
                    </div>
                </button>
            </div>

            <div class="divider"></div>

            <div class="recent-section">
                <span class="recent-label">Recent Workflows</span>
                <div class="recent-list">
                    <div class="recent-item">
                        <span class="dot"></span>
                        <span class="text">Updated AST-001 Location</span>
                        <span class="time">2m ago</span>
                    </div>
                    <div class="recent-item">
                        <span class="dot"></span>
                        <span class="text">Exported Inventory Report</span>
                        <span class="time">15m ago</span>
                    </div>
                </div>
            </div>
        </div>
    </div>
</aside>

<style>
    .quick-actions-container {
        width: 100%;
        height: 100%;
        display: flex;
    }

    .panel-flat {
        width: 100%;
        height: 100%;
        background: var(--bg-window);
        border: 1px solid var(--glass-border);
        border-radius: var(--radius-floating);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        box-shadow: none; 
    }

    .panel-header {
        padding: 24px 20px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 1px solid var(--glass-border);
    }

    .title { color: var(--text-main); font-size: calc(15px*var(--text-scale)); font-weight: 700; letter-spacing: -0.01em; }
    
    .close-panel-btn { 
        width: 28px;
        height: 28px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--text-dim); 
        background: transparent;
        border-radius: 6px;
        transition: all 0.2s; 
    }
    .close-panel-btn:hover { background: var(--bg-card); color: var(--accent); }

    .panel-content {
        flex: 1;
        padding: 24px 20px;
        display: flex;
        flex-direction: column;
        gap: 24px;
        overflow-y: auto;
        scrollbar-width: none;
    }
    .panel-content::-webkit-scrollbar { display: none; }

    .action-grid { display: flex; flex-direction: column; gap: 10px; }

    .action-card {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 16px;
        padding: 16px;
        background: var(--bg-card);
        border: 1.5px solid var(--glass-border);
        border-radius: 14px;
        text-align: left;
        transition: var(--transition);
    }

    .action-card:hover {
        border-color: var(--accent);
        background: var(--accent-dim);
        transform: translateY(-2px);
    }

    .action-card.primary {
        background: var(--accent);
        border-color: var(--accent);
        color: #fff;
    }
    .action-card.primary .sub { color: rgba(255, 255, 255, 0.7); }
    .action-card.primary:hover {
        background: #006ae6;
        box-shadow: 0 8px 24px rgba(0, 122, 255, 0.3);
    }

    .icon-wrap {
        width: 44px;
        height: 44px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(0, 0, 0, 0.03);
        border-radius: 12px;
        color: var(--accent);
    }
    .primary .icon-wrap { background: rgba(255, 255, 255, 0.15); color: #fff; }

    .meta { display: flex; flex-direction: column; gap: 2px; }
    .label { font-size: calc(14px*var(--text-scale)); font-weight: 700; color: var(--text-main); }
    .primary .label { color: #fff; }
    .sub { font-size: calc(11px*var(--text-scale)); color: var(--text-dim); font-weight: 500; }

    .divider { height: 1px; background: var(--glass-border); }

    .recent-section { display: flex; flex-direction: column; gap: 12px; }
    .recent-label { font-size: calc(10px*var(--text-scale)); font-weight: 800; color: var(--text-dim); text-transform: uppercase; letter-spacing: 0.05em; }

    .recent-list { display: flex; flex-direction: column; gap: 12px; }
    .recent-item {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 4px 0;
    }
    .dot { width: 6px; height: 6px; border-radius: 50%; background: var(--accent); opacity: 0.5; }
    .text { flex: 1; font-size: calc(12px*var(--text-scale)); font-weight: 600; color: var(--text-muted); }
    .time { font-size: calc(10px*var(--text-scale)); color: var(--text-dim); font-weight: 500; }
</style>
