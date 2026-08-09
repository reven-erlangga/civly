<script lang="ts">
    import { uiState } from "$lib/stores/ui.svelte";
    import { colors } from "$lib/guidelines";
    import { tabsState } from "$lib/stores/tabs.svelte";
    import { t } from "$lib/utils/i18n";
    import { fade, fly } from "svelte/transition";
    import { fetchProjects, fetchProjectDocuments, createProject, updateProject } from "../../shared/services/project.service";
    import CreateProject from "../../create/Index.svelte";
    import EditProject from "../../edit/Index.svelte";
    import RemoveProject from "../../remove/Index.svelte";
    import { openConfirmDelete } from "../../remove/stores/remove-project.stores";
    import type { Project, ProjectDocument, CreateProjectInput, UpdateProjectInput } from "../../shared/types/project.type";
    import { Plus, Search, Trash2, FileText, ExternalLink, Pen, X } from "@lucide/svelte";
    import Button from "$lib/components/atoms/Button.svelte";

    let { tab }: { tab: any } = $props();

    let projects = $state<Project[]>([]);
    let loading = $state(true);
    let searchQuery = $state("");
    let showCreateModal = $state(false);
    let showEditModal = $state(false);
    let editingProject = $state<Project | null>(null);
    let selectedProject = $state<Project | null>(null);
    let documents = $state<ProjectDocument[]>([]);
    let docsLoading = $state(false);

    async function loadProjects() {
        loading = true;
        const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
        projects = await fetchProjects(serverUrl);
        loading = false;
    }

    $effect(() => { loadProjects(); });

    const filtered = $derived(
        searchQuery.trim()
            ? projects.filter(p => p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.code.toLowerCase().includes(searchQuery.toLowerCase()))
            : projects
    );

    function openCreate() {
        editingProject = null;
        showCreateModal = true;
    }

    function openEdit(p: Project) {
        editingProject = p;
        showEditModal = true;
    }

    async function onSave(input: CreateProjectInput | UpdateProjectInput) {
        const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
        try {
            if (editingProject) {
                await updateProject(serverUrl, editingProject.id, input as UpdateProjectInput);
            } else {
                await createProject(serverUrl, input as CreateProjectInput);
            }
            showCreateModal = false;
            showEditModal = false;
            editingProject = null;
            await loadProjects();
        } catch (e: any) {
            alert(e.message || "Error saving project");
        }
    }

    function handleDelete(p: Project) {
        openConfirmDelete(p);
    }

    function onProjectDeleted(id: string) {
        if (selectedProject?.id === id) selectedProject = null;
        loadProjects();
    }

    function viewDetail(p: Project) {
        tabsState.openTab(`project-${p.id}`, p.name, `/projects?id=${p.id}`, "m-project");
    }

    async function loadDocs(projectId: string) {
        docsLoading = true;
        const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
        documents = await fetchProjectDocuments(serverUrl, projectId);
        docsLoading = false;
    }

    function selectProject(p: Project) {
        selectedProject = p;
        loadDocs(p.id);
    }

    function statusColor(status: string) {
        switch (status) {
            case 'draft': return 'var(--text-dim)';
            case 'active': return colors.accentBright;
            case 'completed': return colors.success;
            case 'cancelled': return colors.danger;
            default: return 'var(--text-dim)';
        }
    }

    function priorityColor(priority: string) {
        switch (priority) {
            case 'high': return colors.danger;
            case 'medium': return colors.warning;
            case 'low': return colors.success;
            default: return 'var(--text-dim)';
        }
    }

    function formatBudget(b: number): string {
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(b);
    }
</script>

<div class="project-view">
    <div class="list-section" class:with-detail={selectedProject}>
        <div class="page-header">
            <div>
                <h1>{t('project.title') || 'Projects'}</h1>
                <p class="subtitle">{t('project.subtitle') || 'Manage your construction and procurement projects'}</p>
            </div>
            <Button variant="primary" onclick={openCreate}>
                <Plus size="16" />
                {t('project.addProject') || 'New Project'}
            </Button>
        </div>

        <div class="search-bar">
            <Search size="16" class="search-icon" />
            <input bind:value={searchQuery} placeholder={t('project.searchPlaceholder') || 'Search projects...'} class="search-input" />
        </div>

        {#if loading}
            <div class="loading-state">{t('common.loading')}...</div>
        {:else if filtered.length === 0}
            <div class="empty-state">{t('common.noData')}</div>
        {:else}
            <div class="project-grid">
                {#each filtered as item (item.id)}
                    <div class="project-card" class:selected={selectedProject?.id === item.id}
                        onclick={() => selectProject(item)}
                        oncontextmenu={(e) => { e.preventDefault(); openEdit(item); }}
                        role="button" tabindex="0"
                        onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') selectProject(item); }}
                        in:fly={{ y: 8, delay: 100, duration: 300, opacity: 0 }}>
                        <div class="card-top">
                            <div class="code-badge" style="background: {statusColor(item.status)}20; color: {statusColor(item.status)}">
                                {item.code}
                            </div>
                            <div class="priority-dot" style="background: {priorityColor(item.priority)}"></div>
                        </div>
                        <h3 class="card-title">{item.name}</h3>
                        {#if item.description}
                            <p class="card-desc">{item.description}</p>
                        {/if}
                        <div class="card-meta">
                            <span class="meta-item status" style="color: {statusColor(item.status)}">{item.status}</span>
                            <span class="meta-item budget">{formatBudget(item.budget)}</span>
                        </div>
                        <div class="card-actions">
                            <button class="action-btn" onclick={() => viewDetail(item)} title="Open in tab">
                                <ExternalLink size="14" />
                            </button>
                            <button class="action-btn" onclick={() => openEdit(item)} title={t('common.editShort')}>
                                <Pen size={14} />
                            </button>
                            <button class="action-btn danger" onclick={() => handleDelete(item)} title="Delete">
                                <Trash2 size="14" />
                            </button>
                        </div>
                    </div>
                {/each}
            </div>
        {/if}
    </div>

    {#if selectedProject}
        <div class="detail-panel floating-glass" transition:fade={{ duration: 150 }}>
            <div class="detail-header">
                <h2>{selectedProject.name}</h2>
                <button class="close-btn" onclick={() => selectedProject = null} aria-label="Close">
                    <X size={18} />
                </button>
            </div>

            <div class="detail-meta">
                <div class="meta-row"><span class="label">{t('common.code')}</span><span class="value">{selectedProject.code}</span></div>
                <div class="meta-row"><span class="label">{t('project.status')}</span><span class="value" style="color:{statusColor(selectedProject.status)}">{selectedProject.status}</span></div>
                <div class="meta-row"><span class="label">{t('project.priority')}</span><span class="value" style="color:{priorityColor(selectedProject.priority)}">{selectedProject.priority}</span></div>
                <div class="meta-row"><span class="label">{t('project.budget')}</span><span class="value">{formatBudget(selectedProject.budget)}</span></div>
                {#if selectedProject.deadline}
                    <div class="meta-row"><span class="label">{t('project.deadline')}</span><span class="value">{selectedProject.deadline}</span></div>
                {/if}
                {#if selectedProject.serviceProvider}
                    <div class="meta-row"><span class="label">{t('project.serviceProvider')}</span><span class="value">{selectedProject.serviceProvider}</span></div>
                {/if}
                {#if selectedProject.notes}
                    <div class="meta-row notes"><span class="label">{t('project.notes')}</span><p class="value">{selectedProject.notes}</p></div>
                {/if}
            </div>

            <div class="section-title">
                <FileText size="16" />
                {t('project.documents') || 'Documents'}
            </div>

            <div class="doc-list">
                {#if docsLoading}
                    <span class="loading-small">{t('common.loading')}...</span>
                {:else if documents.length === 0}
                    <span class="no-docs">{t('common.noData')}</span>
                {:else}
                    {#each documents as doc}
                        <a href={doc.url} target="_blank" class="doc-item" rel="noreferrer">
                            <FileText size="16" />
                            <span class="doc-name">{doc.fileName || doc.url.split('/').pop()}</span>
                            {#if doc.fileSize}
                                <span class="doc-size">{(doc.fileSize / 1024).toFixed(0)} KB</span>
                            {/if}
                            <ExternalLink size="14" class="doc-link" />
                        </a>
                    {/each}
                {/if}
            </div>
        </div>
    {/if}
</div>

<CreateProject bind:open={showCreateModal} onSave={onSave} />
<EditProject bind:open={showEditModal} project={editingProject} onSave={onSave} />
<RemoveProject onDeleted={onProjectDeleted} />

<style>
    .project-view {
        display: flex;
        gap: 24px;
        height: 100%;
        align-items: flex-start;
    }

    .list-section {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 20px;
    }

    .list-section.with-detail {
        flex: 0 0 55%;
        max-width: 55%;
    }

    .page-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
    }

    .page-header h1 { font-size: calc(24px*var(--text-scale)); font-weight: 900; letter-spacing: -0.02em; margin: 0 0 4px; }
    .subtitle { color: var(--text-dim); font-size: calc(13px*var(--text-scale)); margin: 0; }

    .search-bar {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 16px;
        border-radius: 12px;
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
    }

    /* .search-icon handled inline */
    .search-input {
        flex: 1;
        background: transparent;
        border: none;
        outline: none;
        color: var(--text-main);
        font-size: calc(13px*var(--text-scale));
        font-weight: 600;
    }
    .search-input::placeholder { color: var(--text-dim); opacity: 0.6; }

    .loading-state, .empty-state { padding: 60px 0; text-align: center; color: var(--text-dim); font-size: calc(14px*var(--text-scale)); }

    .project-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
        gap: 12px;
        overflow-y: auto;
        flex: 1;
    }

    .project-card {
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
        border-radius: 14px;
        padding: 18px;
        text-align: left;
        cursor: pointer;
        transition: all 0.2s;
        display: flex;
        flex-direction: column;
        gap: 10px;
        width: 100%;
        color: inherit;
    }

    .project-card:hover, .project-card.selected {
        background: var(--bg-window);
        border-color: var(--accent-dim);
        transform: translateY(-2px);
        box-shadow: var(--shadow-elevation-card-soft);
    }

    .card-top { display: flex; justify-content: space-between; align-items: center; }
    .code-badge { font-size: calc(10px*var(--text-scale)); font-weight: 800; padding: 3px 8px; border-radius: 6px; letter-spacing: 0.05em; }
    .priority-dot { width: 8px; height: 8px; border-radius: 50%; }

    .card-title { font-size: calc(15px*var(--text-scale)); font-weight: 700; color: var(--text-main); margin: 0; }
    .card-desc { font-size: calc(12px*var(--text-scale)); color: var(--text-dim); margin: 0; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; line-clamp: 2; }
    .card-meta { display: flex; gap: 12px; font-size: calc(11px*var(--text-scale)); font-weight: 700; }
    .meta-item.status { text-transform: capitalize; }
    .meta-item.budget { color: var(--text-muted); }

    .card-actions { display: flex; gap: 6px; justify-content: flex-end; border-top: 1px solid var(--glass-border); padding-top: 10px; }
    .action-btn {
        width: 30px; height: 30px; border-radius: 8px;
        display: flex; align-items: center; justify-content: center;
        background: transparent; border: none; color: var(--text-dim);
        cursor: pointer; transition: all 0.15s;
    }
    .action-btn:hover { background: var(--accent-dim); color: var(--accent); }
    .action-btn.danger:hover { background: color-mix(in srgb, var(--color-danger) 10%, transparent); color: var(--color-danger); }

    /* Detail Panel */
    .detail-panel {
        flex: 1;
        padding: 24px;
        display: flex;
        flex-direction: column;
        gap: 20px;
        max-height: calc(100vh - 200px);
        overflow-y: auto;
        position: sticky;
        top: 0;
    }

    .detail-header { display: flex; justify-content: space-between; align-items: flex-start; }
    .detail-header h2 { margin: 0; font-size: calc(18px*var(--text-scale)); font-weight: 800; }
    .close-btn {
        width: 30px; height: 30px; border-radius: 8px;
        display: flex; align-items: center; justify-content: center;
        background: transparent; border: none; color: var(--text-dim);
        cursor: pointer; flex-shrink: 0;
    }
    .close-btn:hover { background: var(--bg-card); color: var(--text-main); }

    .detail-meta { display: flex; flex-direction: column; gap: 10px; }
    .meta-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
    .meta-row .label { font-size: calc(11px*var(--text-scale)); font-weight: 800; color: var(--text-dim); text-transform: uppercase; letter-spacing: 0.05em; flex-shrink: 0; }
    .meta-row .value { font-size: calc(13px*var(--text-scale)); font-weight: 600; color: var(--text-main); text-align: right; word-break: break-word; }
    .meta-row.notes { flex-direction: column; align-items: flex-start; }
    .meta-row.notes .value { text-align: left; font-weight: 400; line-height: 1.5; }

    .section-title {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: calc(13px*var(--text-scale));
        font-weight: 800;
        color: var(--text-main);
        padding-bottom: 8px;
        border-bottom: 1px solid var(--glass-border);
    }

    .doc-list { display: flex; flex-direction: column; gap: 6px; }
    .doc-item {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 12px;
        border-radius: 10px;
        background: var(--bg-card);
        color: var(--text-main);
        text-decoration: none;
        transition: all 0.15s;
    }
    .doc-item:hover { background: var(--accent-dim); color: var(--accent); }
    .doc-name { flex: 1; font-size: calc(12px*var(--text-scale)); font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .doc-size { font-size: calc(10px*var(--text-scale)); font-weight: 600; color: var(--text-dim); flex-shrink: 0; }
    .loading-small, .no-docs { font-size: calc(12px*var(--text-scale)); color: var(--text-dim); padding: 12px; text-align: center; }

    @media (max-width: 1024px) {
        .project-view { flex-direction: column; }
        .list-section.with-detail { flex: 1; max-width: 100%; }
        .detail-panel { position: static; max-height: none; }
    }
</style>
