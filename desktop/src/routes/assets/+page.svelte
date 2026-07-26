<script lang="ts">
    import { uiState } from "$lib/stores/ui.svelte";
    import { contextMenuState } from "../../features/context-menu/stores/context-menu.store.svelte";

    let assets = [
        { id: "AST-001", name: "MacBook Pro M3", category: "Electronics", user: "Felix", status: "Active", value: "$2,499" },
        { id: "AST-002", name: "Dell U2723QE Monitor", category: "Peripherals", user: "Sarah", status: "Active", value: "$580" },
        { id: "AST-003", name: "Herman Miller Aeron", category: "Furniture", user: "None", status: "Maintenance", value: "$1,200" },
        { id: "AST-004", name: "Cisco C9200L Switch", category: "Networking", user: "IT Lab", status: "Active", value: "$3,500" },
    ];

    let selectedCategory = $state("All");

    function handleRightClick(e: MouseEvent, item: any) {
        contextMenuState.show(e, item, [
            { 
                label: 'Properties', 
                icon: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>',
                action: () => uiState.openProperties(item)
            },
            { 
                label: 'Edit Asset', 
                icon: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>',
                action: () => {} 
            },
            { label: 'divider' },
            { 
                label: 'Delete', 
                danger: true,
                icon: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>',
                action: () => {} 
            }
        ]);
    }

    const filteredAssets = $derived(
        selectedCategory === "All" ? assets : assets.filter(a => a.category === selectedCategory)
    );

    function handleDragStart(e: DragEvent, item: any) {
        const x = e.clientX ?? 0;
        const y = e.clientY ?? 0;
        uiState.startDrag(item, x, y, x, y);
        // Custom drag image could go here
        e.dataTransfer?.setData("text/plain", JSON.stringify(item));
    }
</script>

<div class="assets-view">
    <div class="toolbar">
        <div class="filters">
            {#each ["All", "Electronics", "Furniture", "Peripherals", "Networking"] as cat}
                <button 
                    class="filter-btn" 
                    class:active={selectedCategory === cat}
                    onclick={() => selectedCategory = cat}
                >
                    {cat}
                </button>
            {/each}
        </div>
        <button class="add-btn">+ Add Asset</button>
    </div>

    <div class="table-container">
        <table>
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Category</th>
                    <th>User</th>
                    <th>Status</th>
                    <th>Value</th>
                </tr>
            </thead>
            <tbody>
                {#each filteredAssets as asset}
                    <tr 
                        class:shaking={uiState.isDragging}
                        draggable="true"
                        oncontextmenu={(e) => handleRightClick(e, asset)}
                        ondragstart={(e) => handleDragStart(e, asset)}
                        ondragend={() => uiState.endDrag()}
                    >
                        <td class="id-col">{asset.id}</td>
                        <td class="name-col">{asset.name}</td>
                        <td class="contrast-text">{asset.category}</td>
                        <td class="contrast-text">{asset.user}</td>
                        <td>
                            <span class="status-pill {asset.status.toLowerCase()}">{asset.status}</span>
                        </td>
                        <td class="value-col">{asset.value}</td>
                    </tr>
                {/each}
            </tbody>
        </table>
    </div>
</div>

<style>
    .assets-view {
        display: flex;
        flex-direction: column;
        gap: 24px;
        animation: fadeIn 0.4s ease;
    }

    @keyframes fadeIn {
        from { opacity: 0; transform: translateY(8px); }
        to { opacity: 1; transform: translateY(0); }
    }

    .toolbar {
        display: flex;
        justify-content: space-between;
        align-items: center;
    }

    .filters {
        display: flex;
        gap: 8px;
    }

    .filter-btn {
        padding: 6px 16px;
        border-radius: 10px;
        font-size: 13px;
        font-weight: 600;
        color: var(--text-dim);
        background: rgba(255, 255, 255, 0.04);
        transition: all 0.2s;
    }

    .filter-btn:hover { background: rgba(255, 255, 255, 0.08); color: var(--text-main); }
    .filter-btn.active { background: var(--accent); color: #fff; }

    .add-btn {
        font-size: 13px;
        font-weight: 700;
        color: var(--accent);
    }

    .table-container {
        overflow-x: auto;
    }

    table {
        width: 100%;
        border-collapse: collapse;
        font-size: 14px;
    }

    th {
        text-align: left;
        padding: 14px 16px;
        color: var(--text-dim);
        font-weight: 800;
        font-size: 11px;
        text-transform: uppercase;
        letter-spacing: 0.1em;
        border-bottom: 1px solid var(--glass-border);
    }

    td {
        padding: 18px 16px;
        color: #fff;
        border-bottom: 1px solid rgba(255, 255, 255, 0.04);
        transition: transform 0.2s;
    }

    .contrast-text {
        color: var(--text-muted);
        font-weight: 500;
    }

    tr { cursor: grab; }
    tr:active { cursor: grabbing; }

    tr:hover td {
        background: rgba(255, 255, 255, 0.02);
    }

    /* WIGGLE/SHAKE ANIMATION FOR DRAGGING */
    tr.shaking {
        animation: shake 0.3s infinite ease-in-out;
        opacity: 0.7;
    }

    @keyframes shake {
        0%, 100% { transform: rotate(0.5deg); }
        50% { transform: rotate(-0.5deg); }
    }

    .id-col { font-family: 'JetBrains Mono', monospace; color: var(--accent); font-weight: 700; font-size: 13px; }
    .name-col { font-weight: 700; color: #fff; font-size: 15px; }

    .status-pill {
        padding: 4px 12px;
        border-radius: 20px;
        font-size: 10px;
        font-weight: 900;
        text-transform: uppercase;
    }
    .status-pill.active { background: rgba(50, 215, 75, 0.15); color: #32d74b; }
    .status-pill.maintenance { background: rgba(255, 159, 10, 0.15); color: #ff9f0a; }

    .value-col { font-weight: 800; color: #fff; }
</style>
