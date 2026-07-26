<script lang="ts">
    import { uiState } from "$lib/stores/ui.svelte";
    import { tabsState } from "$lib/stores/tabs.svelte";
    import { fade, scale } from "svelte/transition";
    import Input from "$lib/components/atoms/Input.svelte";
    import { projectsState } from "$lib/stores/projects.svelte";

    function portal(node: HTMLElement) {
        document.body.appendChild(node);
        return {
            destroy() {
                if (node.parentNode === document.body) {
                    document.body.removeChild(node);
                }
            }
        };
    }
    import {
        Search,
        LayoutGrid,
        Package,
        Wrench,
        Plus,
        Download,
        Briefcase,
        FileText,
        Sparkles,
        ChevronRight
    } from "@lucide/svelte";

    let inputValue = $state("");
    let searchQuery = $state("");
    let debounceTimer: any = null;

    $effect(() => {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            searchQuery = inputValue;
        }, 150);
        return () => {
            if (debounceTimer) clearTimeout(debounceTimer);
        };
    });

    let inputComponent = $state<any>(null);

    type SearchResult = {
        id: string;
        name: string;
        category: string;
        icon: string;
        action: () => void;
    };

    const results = $derived.by<SearchResult[]>(() => {
        const query = searchQuery.toLowerCase().trim();
        const base: SearchResult[] = [
            { id: 'dash', name: 'Go to Dashboard', category: 'Navigation', icon: 'grid', action: () => tabsState.openTab('dashboard', 'Dashboard', '/', 'm-grid') },
            { id: 'assets', name: 'Inventory / Assets', category: 'Navigation', icon: 'box', action: () => tabsState.openTab('companies', 'Company', '/companies', 'm-box') },
            { id: 'maint', name: 'Maintenance Logs', category: 'Navigation', icon: 'tool', action: () => tabsState.openTab('maintenance', 'Maintenance', '/maintenance', 'm-tool') },
            { id: 'add', name: 'Add New Asset', category: 'Actions', icon: 'plus', action: () => { uiState.openQuickActions(); } },
            { id: 'export', name: 'Export Data to CSV', category: 'Actions', icon: 'download', action: () => { alert("Exporting data..."); } }
        ];

        let filtered = query 
            ? base.filter(r => r.name.toLowerCase().includes(query)) 
            : base;

        if (query) {
            // 1. Search projects
            for (const project of projectsState.projects) {
                if (
                    project.name.toLowerCase().includes(query) ||
                    project.description.toLowerCase().includes(query) ||
                    project.company.toLowerCase().includes(query) ||
                    project.manager.name.toLowerCase().includes(query)
                ) {
                    filtered.push({
                        id: `project-${project.id}`,
                        name: `Proyek: ${project.name}`,
                        category: 'Projects',
                        icon: 'project',
                        action: () => {
                            tabsState.openTab('projects', 'Projects', `/projects?id=${project.id}`, 'm-project');
                        }
                    });
                }

                // 2. Search project files (and contents/ocrText!)
                for (const file of project.files) {
                    const nameMatch = file.name.toLowerCase().includes(query);
                    const ocrMatch = file.ocrText && file.ocrText.toLowerCase().includes(query);
                    const contentMatch = file.content && file.content.toLowerCase().includes(query);

                    if (nameMatch || ocrMatch || contentMatch) {
                        let snippet = "";
                        if (ocrMatch || contentMatch) {
                            const text = file.ocrText || file.content || "";
                            const idx = text.toLowerCase().indexOf(query);
                            const start = Math.max(0, idx - 30);
                            const end = Math.min(text.length, idx + query.length + 40);
                            snippet = `...${text.slice(start, end).replace(/\s+/g, ' ')}...`;
                        }

                        filtered.push({
                            id: `file-${project.id}-${file.name}`,
                            name: `Berkas: ${file.name} (${project.name})`,
                            category: snippet ? `Content match: "${snippet}"` : 'Project Files',
                            icon: 'file',
                            action: () => {
                                tabsState.openTab('projects', 'Projects', `/projects?id=${project.id}&previewFile=${file.name}`, 'm-project');
                            }
                        });
                    }
                }
            }

            // 3. Add a special AI Ask command at the top
            filtered.unshift({
                id: 'ask-ai-search',
                name: `Tanya AI tentang: "${inputValue}"`,
                category: 'AI Assistant',
                icon: 'sparkles',
                action: () => {
                    uiState.openAiAssistant();
                    uiState.aiSearchQuery = inputValue;
                }
            });
        }

        return filtered;
    });

    function handleKeyDown(e: KeyboardEvent) {
        if (e.key === "Escape") {
            e.preventDefault();
            uiState.closeSearch();
        }
    }

    $effect(() => {
        if (uiState.showSearch && inputComponent) {
            setTimeout(() => inputComponent.focus(), 50);
        }
    });
</script>

<svelte:window onkeydown={handleKeyDown} />

{#if uiState.showSearch}
    <div 
        use:portal
        class="search-overlay" 
        transition:fade={{ duration: 150 }} 
        onmousedown={() => uiState.closeSearch()} 
        role="presentation"
    >
        <div 
            class="search-modal floating-glass" 
            transition:scale={{ start: 0.98, duration: 150 }} 
            onmousedown={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            tabindex="0"
        >
            <div class="search-input-area">
                <Input 
                    bind:this={inputComponent}
                    bind:value={inputValue}
                    onkeydown={handleKeyDown}
                    placeholder="Type to search..." 
                    class="modal-search-input"
                >
                    {#snippet prefix()}
                        <Search size="20" class="search-icon" />
                    {/snippet}
                    {#snippet suffix()}
                        <div class="esc-badge">ESC</div>
                    {/snippet}
                </Input>
            </div>

            <div class="search-body">
                {#if results.length > 0}
                    <div class="section-label">Suggestions</div>
                    <div class="results-grid">
                        {#each results as result}
                            <button 
                                class="result-card" 
                                onclick={() => { result.action(); uiState.closeSearch(); }}
                            >
                                <div class="icon-box">
                                    {#if result.icon === 'grid'}<LayoutGrid size="20" />{/if}
                                    {#if result.icon === 'box'}<Package size="20" />{/if}
                                    {#if result.icon === 'tool'}<Wrench size="20" />{/if}
                                    {#if result.icon === 'plus'}<Plus size="20" />{/if}
                                    {#if result.icon === 'download'}<Download size="20" />{/if}
                                    {#if result.icon === 'project'}<Briefcase size="20" />{/if}
                                    {#if result.icon === 'file'}<FileText size="20" />{/if}
                                    {#if result.icon === 'sparkles'}<Sparkles size="20" />{/if}
                                </div>
                                <div class="meta">
                                    <span class="title">{result.name}</span>
                                    <span class="category">{result.category}</span>
                                </div>
                                <ChevronRight class="chevron" size="16" />
                            </button>
                        {/each}
                    </div>
                {:else}
                    <div class="empty-state">No matches for "<span>{searchQuery}</span>"</div>
                {/if}
            </div>

            <div class="search-footer">
                <div class="hint"><span>↑↓</span> Navigate</div>
                <div class="hint"><span>↵</span> Select</div>
                <div class="hint"><span>ESC</span> Close</div>
            </div>
        </div>
    </div>
{/if}

<style>
    .search-overlay {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.4);
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        z-index: 1000000;
        display: flex;
        justify-content: center;
        padding-top: 10vh;
    }

    .search-modal {
        width: 100%;
        max-width: 640px;
        height: fit-content;
        display: flex;
        flex-direction: column;
        overflow: hidden;
    }

    .search-input-area {
        padding: 24px;
        border-bottom: 1px solid var(--glass-border);
    }

    :global(.modal-search-input) {
        height: 56px !important;
        padding: 0 24px !important;
        background: var(--bg-card) !important;
    }

    :global(.modal-search-input input) {
        font-size: 17px !important;
    }

    :global(.search-icon) {
        color: var(--accent) !important;
    }

    .esc-badge {
        font-size: 10px;
        font-weight: 900;
        color: var(--text-dim);
        background: var(--bg-card);
        padding: 4px 10px;
        border-radius: 8px;
        border: 1px solid var(--glass-border);
    }

    .search-body {
        max-height: 480px;
        overflow-y: auto;
        padding: 8px 16px;
        scrollbar-width: none;
    }

    .search-body::-webkit-scrollbar { display: none; }

    .section-label {
        font-size: 11px;
        font-weight: 800;
        color: var(--text-dim);
        text-transform: uppercase;
        letter-spacing: 0.12em;
        padding: 12px 16px 8px;
    }

    .results-grid { display: flex; flex-direction: column; gap: 4px; padding-bottom: 12px; }

    .result-card {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 16px;
        padding: 14px 20px;
        border-radius: 16px;
        background: transparent;
        color: var(--text-muted);
        text-align: left;
        transition: var(--transition);
        border: none;
        cursor: pointer;
    }

    .result-card:hover {
        background: var(--accent) !important;
        color: #fff !important;
        transform: scale(1.01) translateX(4px);
    }

    .icon-box {
        width: 24px;
        height: 24px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--text-dim);
    }

    .result-card:hover .icon-box { color: #fff; }

    .meta { flex: 1; display: flex; flex-direction: column; }
    .title { font-size: 16px; font-weight: 700; color: var(--text-main); }
    .result-card:hover .title { color: #fff; }
    .category { font-size: 12px; opacity: 0.7; font-weight: 500; }

    :global(.chevron) {
        opacity: 0;
        transition: opacity 0.2s;
    }
    .result-card:hover :global(.chevron) { opacity: 0.8; }

    .search-footer {
        padding: 16px 32px;
        border-top: 1px solid var(--glass-border);
        display: flex;
        gap: 32px;
        background: var(--bg-card);
    }

    .hint { font-size: 12px; color: var(--text-dim); display: flex; gap: 10px; align-items: center; font-weight: 700; }
    .hint span { color: var(--text-main); background: var(--bg-card); border: 1px solid var(--glass-border); padding: 2px 8px; border-radius: 6px; }

    .empty-state { padding: 80px 20px; text-align: center; color: var(--text-dim); font-size: 16px; }
    .empty-state span { color: var(--text-main); font-weight: 700; }
</style>
