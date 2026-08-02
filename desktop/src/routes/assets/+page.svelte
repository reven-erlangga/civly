<script lang="ts">
    import { uiState } from "$lib/stores/ui.svelte";
    import { contextMenuState } from "../../features/core/context-menu/stores/context-menu.stores.svelte";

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
                icon: 'm-edit',
                action: () => uiState.openProperties(item)
            },
            { 
                label: 'Edit Asset', 
                icon: 'm-pencil',
                action: () => {} 
            },
            { label: 'divider' },
            { 
                label: 'Delete', 
                danger: true,
                icon: 'm-trash',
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
