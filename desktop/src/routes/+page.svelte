<script lang="ts">
    import { onMount } from "svelte";
    import { Building, ChevronRight } from "@lucide/svelte";
    import { companiesState } from "$lib/stores/companies.svelte";
    import { tabsState } from "$lib/stores/tabs.svelte";
    import MainLayout from "$lib/layouts/MainLayout.svelte";
    import { StatCard } from "$lib/components/molecules";
    import { t } from "$lib/utils/i18n";
    import { projectListStore } from "../features/management/project/read/stores/project-list.stores";
    import type { Project } from "../features/management/project/shared/types/project.type";
    import { createProcurementFetchStore } from "../features/management/procurement/read/stores/procurement-fetch.stores";
    import type { Procurement } from "../features/management/procurement/shared/types/procurement.type";

    const procurementFetchStore = createProcurementFetchStore();
    const procurementData = procurementFetchStore.data;

    const projects = $derived<Project[]>($projectListStore.projects ?? []);
    const procurements = $derived<Procurement[]>($procurementData ?? []);
    const companies = $derived(companiesState.companies);

    onMount(() => {
        projectListStore.loadProjects().catch(() => {});
        procurementFetchStore.loadAll().catch(() => {});
    });

    const statusKey = (s: string | null | undefined): string => (s || "").toLowerCase();

    const activeProjects = $derived(
        projects.filter((p) => statusKey(p.status) === "active").length,
    );
    const totalProjects = $derived(projects.length);
    const totalProcurements = $derived(procurements.length);

    const topCompanies = $derived(
        companies.slice(0, 5),
    );

    const recentProjects = $derived.by(() => {
        return [...projects]
            .sort((a, b) => (b.updatedAt || b.createdAt || "").localeCompare(a.updatedAt || a.createdAt || ""))
            .slice(0, 5);
    });

    function navigateToTab(id: string, name: string, path: string, icon: string) {
        tabsState.openTab(id, name, path, icon);
    }

    const statusLabel = (s: string): string => {
        const k = statusKey(s);
        if (k === "active") return t('dashboard.statusActive');
        if (k === "draft") return t('dashboard.planning');
        if (k === "completed") return t('dashboard.completed');
        if (k === "cancelled") return t('dashboard.statusCancelled');
        return s || "-";
    };

    const statusClass = (s: string): string => {
        const k = statusKey(s);
        if (k === "active") return "status-active";
        if (k === "draft") return "status-planning";
        if (k === "completed") return "status-completed";
        return "status-cancelled";
    };

    const companyStatusClass = (s: string | undefined): string => {
        const k = statusKey(s);
        if (k === "active") return "status-active";
        return "status-cancelled";
    };
</script>

<MainLayout>
    <div class="dashboard-view animate-up">
        <!-- Header -->
        <div class="header-section">
            <h1>{t('dashboard.overview')}</h1>
            <p class="subtitle">{t('dashboard.subtitle')}</p>
        </div>

        <!-- Stats Grid -->
        <div class="stats-grid">
            <StatCard
                label={t('dashboard.totalProjects')}
                value={String(totalProjects)}
                desc={`${activeProjects} ${t('dashboard.active').toLowerCase()}`}
                size="lg"
            />
            <StatCard
                label={t('dashboard.activeProjects')}
                value={String(activeProjects)}
                desc={t('dashboard.running')}
                size="lg"
                color="var(--accent)"
            />
            <StatCard
                label={t('dashboard.procurementLabel') || 'Pengadaan'}
                value={String(totalProcurements)}
                desc={t('dashboard.running')}
                size="lg"
                color="var(--color-success)"
            />
            <StatCard
                label={t('dashboard.contractorPartners')}
                value={String(companies.length)}
                desc={t('dashboard.companiesDesc')}
                size="lg"
                color="#5e5ce6"
            />
        </div>

        <!-- Content Grid -->
        <div class="content-grid">
            <!-- Mitra Kontraktor -->
            <div class="glass-card panel-card">
                <div class="section-header-row">
                    <h3>{t('dashboard.contractorPartners')}</h3>
                    <button
                        class="view-all-btn"
                        onclick={() => navigateToTab("companies", "Company", "/companies", "m-box")}
                    >{t('dashboard.viewAll')}</button>
                </div>

                <div class="entity-list">
                    {#if topCompanies.length > 0}
                        {#each topCompanies as company (company.id)}
                            <button
                                class="list-item"
                                onclick={() => navigateToTab("companies", "Company", "/companies", "m-box")}
                            >
                                <div class="item-avatar">
                                    {#if company.logo}
                                        <img src={company.logo} alt={company.name} class="avatar-img" />
                                    {:else}
                                        <Building size={18} />
                                    {/if}
                                </div>
                                <div class="item-meta">
                                    <span class="item-title">{company.name}</span>
                                    <span class="item-subtitle">
                                        <span class={companyStatusClass(company.status)}>
                                            {company.status || "-"}
                                        </span>
                                    </span>
                                </div>
                                <div class="item-arrow">
                                    <ChevronRight size={14} />
                                </div>
                            </button>
                        {/each}
                    {:else}
                        <p class="empty-text">{t('dashboard.noProjects')}</p>
                    {/if}
                </div>
            </div>

            <!-- Proyek Terbaru -->
            <div class="glass-card panel-card">
                <div class="section-header-row">
                    <h3>{t('dashboard.recentProjects')}</h3>
                    <button
                        class="view-all-btn"
                        onclick={() => navigateToTab("projects", "Projects", "/projects", "m-project")}
                    >{t('dashboard.viewAll')}</button>
                </div>

                <div class="entity-list">
                    {#if recentProjects.length > 0}
                        {#each recentProjects as project (project.id)}
                            <button
                                class="list-item"
                                onclick={() => navigateToTab(`project-${project.id}`, project.name, `/projects?id=${project.id}`, "m-project")}
                            >
                                <div class="item-visual">
                                    <Building size={18} />
                                </div>
                                <div class="item-meta">
                                    <span class="item-title">{project.name}</span>
                                    <span class="item-subtitle">
                                        {project.code || ""} •
                                        <span class={statusClass(project.status)}>
                                            {statusLabel(project.status)}
                                        </span>
                                        {#if project.deadline}
                                            • {project.deadline}
                                        {/if}
                                    </span>
                                </div>
                                <div class="item-arrow">
                                    <ChevronRight size={14} />
                                </div>
                            </button>
                        {/each}
                    {:else}
                        <p class="empty-text">{t('dashboard.noProjects')}</p>
                    {/if}
                </div>
            </div>
        </div>
    </div>
</MainLayout>

<style>
    .dashboard-view {
        display: flex;
        flex-direction: column;
        gap: 32px;
        width: 100%;
        container-type: inline-size;
    }

    .header-section h1 {
        font-size: calc(24px*var(--text-scale));
        font-weight: 900;
        letter-spacing: -0.02em;
        margin-bottom: 4px;
        color: var(--text-main);
    }
    .subtitle {
        color: var(--text-dim);
        font-size: calc(13px*var(--text-scale));
    }

    .stats-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 20px;
    }
    @container (max-width: 820px) {
        .stats-grid { grid-template-columns: repeat(2, 1fr); }
    }
    @container (max-width: 460px) {
        .stats-grid { grid-template-columns: 1fr; }
    }

    .glass-card {
        background: var(--bg-window);
        backdrop-filter: blur(20px);
        -webkit-backdrop-filter: blur(20px);
        border: 1px solid var(--glass-border);
        border-radius: var(--radius-floating);
    }

    .content-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 24px;
        align-items: start;
    }
    @container (max-width: 780px) {
        .content-grid { grid-template-columns: 1fr; }
    }

    .panel-card {
        padding: 24px;
        display: flex;
        flex-direction: column;
        gap: 16px;
    }
    .panel-card h3 {
        font-size: calc(16px*var(--text-scale));
        font-weight: 800;
        color: var(--text-main);
        letter-spacing: -0.01em;
    }

    .section-header-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
    }
    .view-all-btn {
        background: transparent;
        color: var(--accent);
        font-size: calc(12px*var(--text-scale));
        font-weight: 750;
        cursor: pointer;
    }
    .view-all-btn:hover { text-decoration: underline; }

    .entity-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
    }

    .list-item {
        background: rgba(255, 255, 255, 0.03);
        border: 1px solid var(--glass-border);
        border-radius: 14px;
        padding: 12px 14px;
        display: flex;
        align-items: center;
        gap: 14px;
        transition: all 0.2s;
        text-align: left;
        width: 100%;
        cursor: pointer;
    }
    .list-item:hover {
        background: rgba(255, 255, 255, 0.08);
        transform: translateX(4px);
    }

    .item-avatar {
        width: 36px;
        height: 36px;
        border-radius: 10px;
        background: var(--accent-dim);
        color: var(--accent);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        overflow: hidden;
    }
    .avatar-img {
        width: 100%;
        height: 100%;
        object-fit: contain;
    }

    .item-visual {
        width: 36px;
        height: 36px;
        background: rgba(255, 255, 255, 0.05);
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: var(--text-dim);
        flex-shrink: 0;
    }

    .item-meta {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
    }
    .item-title {
        font-size: calc(13px*var(--text-scale));
        font-weight: 700;
        color: var(--text-main);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
    .item-subtitle {
        font-size: calc(11px*var(--text-scale));
        color: var(--text-dim);
    }

    .item-arrow { color: var(--text-dim); }

    .status-active { color: var(--color-success); font-weight: 700; }
    .status-planning { color: var(--accent-bright); font-weight: 700; }
    .status-completed { color: var(--color-success); font-weight: 700; }
    .status-cancelled { color: var(--color-danger); font-weight: 700; }

    .empty-text {
        font-size: calc(12px*var(--text-scale));
        color: var(--text-dim);
        text-align: center;
        padding: 12px 0;
    }

    .animate-up {
        animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }
    @keyframes slideUp {
        from { opacity: 0; transform: translateY(12px); }
        to { opacity: 1; transform: translateY(0); }
    }
</style>
