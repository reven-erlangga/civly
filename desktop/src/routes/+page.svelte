<script lang="ts">
    import { onMount } from "svelte";
    import { Building, Ticket as TicketIcon, ChevronRight } from "@lucide/svelte";
    import { companiesState } from "$lib/stores/companies.svelte";
    import { tabsState } from "$lib/stores/tabs.svelte";
    import MainLayout from "$lib/layouts/MainLayout.svelte";
    import StatCard from "$lib/components/molecules/StatCard.svelte";
    import { t } from "$lib/utils/i18n";
    import { projectListStore } from "../features/management/project/read/stores/project-list.stores";
    import type { Project } from "../features/management/project/shared/types/project.type";
    import { createProcurementFetchStore } from "../features/management/procurement/read/stores/procurement-fetch.stores";
    import type { Procurement } from "../features/management/procurement/shared/types/procurement.type";
    import { createTicketStore } from "../features/operations/ticket/read/stores/ticket.stores";
    import type { Ticket as TicketRecord } from "../features/operations/ticket/shared/types/ticket.type";

    const procurementFetchStore = createProcurementFetchStore();
    const ticketStore = createTicketStore();

    // Extract inner stores so $auto-subscription works
    const procurementData = procurementFetchStore.data;
    const ticketData = ticketStore.tickets;

    // Real data sources (combined): Projects (GraphQL) + Procurement (local SQLite + backend)
    const projects = $derived<Project[]>($projectListStore.projects ?? []);
    const procurements = $derived<Procurement[]>($procurementData ?? []);
    const tickets = $derived<TicketRecord[]>($ticketData ?? []);
    const companies = $derived(companiesState.companies);

    onMount(() => {
        projectListStore.loadProjects().catch(() => {});
        procurementFetchStore.loadAll().catch(() => {});
        ticketStore.loadTickets().catch(() => {});
    });

    // Normalized status buckets across Projects + Procurement
    const statusKey = (s: string | null | undefined): string => (s || "").toLowerCase();

    const activeProjects = $derived(
        projects.filter((p) => statusKey(p.status) === "active").length +
        procurements.filter((p) => statusKey(p.status) === "active").length,
    );
    const planningCount = $derived(
        projects.filter((p) => statusKey(p.status) === "draft").length +
        procurements.filter((p) => statusKey(p.status) === "draft").length,
    );
    const completedCount = $derived(
        projects.filter((p) => statusKey(p.status) === "completed").length +
        procurements.filter((p) => statusKey(p.status) === "completed").length,
    );
    const cancelledCount = $derived(
        projects.filter((p) => ["cancelled", "on hold", "onhold"].includes(statusKey(p.status))).length +
        procurements.filter((p) => statusKey(p.status) === "cancelled").length,
    );
    const totalProjects = $derived(projects.length + procurements.length);

    // Recent items (projects + procurements) sorted by most recently updated
    const recentItems = $derived.by(() => {
        const items = [
            ...projects.map((p) => ({
                id: `project-${p.id}`,
                name: p.name,
                subtitle: `${p.code || ""} • ${p.serviceProvider || "—"}`.trim(),
                status: p.status,
                updatedAt: p.updatedAt || p.createdAt || "",
                target: { tabId: `project-${p.id}`, title: p.name, path: `/projects?id=${p.id}` },
            })),
            ...procurements.map((p) => ({
                id: `proc-${p.id}`,
                name: p.name,
                subtitle: `${p.code || ""} • ${p.serviceProvider || "—"}`.trim(),
                status: p.status,
                updatedAt: p.updatedAt || p.createdAt || "",
                target: { tabId: `procurement-${p.id}`, title: p.name, path: `/procurement?id=${p.id}` },
            })),
        ];
        return items
            .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""))
            .slice(0, 4);
    });

    const recentTickets = $derived(tickets.slice(0, 4));

    // Navigation actions
    function navigateToTab(id: string, name: string, path: string, icon: string) {
        tabsState.openTab(id, name, path, icon);
    }

    function openItem(item: { target: { tabId: string; title: string; path: string } }) {
        tabsState.openTab(item.target.tabId, item.target.title, item.target.path, "m-box");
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
</script>

<MainLayout>
    <div class="dashboard-view animate-up">
        <!-- Header Section -->
        <div class="header-section">
            <h1>{t('dashboard.overview')}</h1>
            <p class="subtitle">
                {t('dashboard.subtitle')}
            </p>
        </div>

        <!-- Stats Grid (real data) -->
        <div class="stats-grid">
            <StatCard
                label={t('dashboard.totalProjects')}
                value={String(totalProjects)}
                desc={`${projects.length} ${t('dashboard.projectsLabel')} • ${procurements.length} ${t('dashboard.procurementsLabel')}`}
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
                label={t('dashboard.contractorPartners')}
                value={String(companies.length)}
                desc={t('dashboard.companiesDesc')}
                size="lg"
                color="#5e5ce6"
            />
            <StatCard
                label={t('dashboard.supportTickets')}
                value={String(tickets.length)}
                desc={t('dashboard.ticketsDesc')}
                size="lg"
                color="var(--color-warning)"
            />
        </div>

        <!-- Layout Grid for Analytics & Content -->
        <div class="dashboard-layout">
            <!-- Left Side: Project Status & Quick Actions -->
            <div class="left-section">
                <!-- Project Status Analytics Card -->
                <div class="glass-card panel-card">
                    <h3>{t('dashboard.projectDistribution')}</h3>
                    <p class="panel-desc">
                        {t('dashboard.distributionDesc')}
                    </p>

                    <div class="status-distribution-list">
                        <div class="dist-row">
                            <div class="dist-labels">
                                <span class="status-name text-progress"
                                    >{t('dashboard.inProgress')}</span
                                >
                                <span class="status-count"
                                    >{activeProjects} {t('dashboard.projectsLabel')}</span
                                >
                            </div>
                            <div class="progress-track">
                                <div
                                    class="progress-bar in-progress"
                                    style="width: {totalProjects > 0
                                        ? (activeProjects / totalProjects) * 100
                                        : 0}%"
                                ></div>
                            </div>
                        </div>

                        <div class="dist-row">
                            <div class="dist-labels">
                                <span class="status-name text-planning"
                                    >{t('dashboard.planning')}</span
                                >
                                <span class="status-count"
                                    >{planningCount} {t('dashboard.projectsLabel')}</span
                                >
                            </div>
                            <div class="progress-track">
                                <div
                                    class="progress-bar planning"
                                    style="width: {totalProjects > 0
                                        ? (planningCount / totalProjects) * 100
                                        : 0}%"
                                ></div>
                            </div>
                        </div>

                        <div class="dist-row">
                            <div class="dist-labels">
                                <span class="status-name text-completed"
                                    >{t('dashboard.completed')}</span
                                >
                                <span class="status-count"
                                    >{completedCount} {t('dashboard.projectsLabel')}</span
                                >
                            </div>
                            <div class="progress-track">
                                <div
                                    class="progress-bar completed"
                                    style="width: {totalProjects > 0
                                        ? (completedCount / totalProjects) * 100
                                        : 0}%"
                                ></div>
                            </div>
                        </div>

                        <div class="dist-row">
                            <div class="dist-labels">
                                <span class="status-name text-onhold">{t('dashboard.onHold')}</span>
                                <span class="status-count"
                                    >{cancelledCount} {t('dashboard.projectsLabel')}</span
                                >
                            </div>
                            <div class="progress-track">
                                <div
                                    class="progress-bar onhold"
                                    style="width: {totalProjects > 0
                                        ? (cancelledCount / totalProjects) * 100
                                        : 0}%"
                                ></div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Quick Actions Panel -->
                <div class="glass-card panel-card">
                    <h3>{t('dashboard.quickActions')}</h3>
                    <div class="quick-actions-grid">
                        <button
                            class="action-btn"
                            onclick={() =>
                                navigateToTab(
                                    "projects",
                                    "Projects",
                                    "/projects",
                                    "m-project",
                                )}
                        >
                            <div class="action-icon project"><Building size={20} /></div>
                            <span>{t('dashboard.manageProjects')}</span>
                        </button>
                        <button
                            class="action-btn"
                            onclick={() =>
                                navigateToTab(
                                    "companies",
                                    "Company",
                                    "/companies",
                                    "m-box",
                                )}
                        >
                            <div class="action-icon contractor"><Building size={20} /></div>
                            <span>{t('dashboard.addContractor')}</span>
                        </button>
                        <button
                            class="action-btn"
                            onclick={() =>
                                navigateToTab(
                                    "maintenance",
                                    "Tickets",
                                    "/maintenance",
                                    "m-ticket",
                                )}
                        >
                            <div class="action-icon ticket"><TicketIcon size={20} /></div>
                            <span>{t('dashboard.createTicket')}</span>
                        </button>
                    </div>
                </div>
            </div>

            <!-- Right Side: Recent Projects & Tickets -->
            <div class="right-section">
                <!-- Recent Projects List -->
                <div class="glass-card panel-card">
                    <div class="section-header-row">
                        <h3>{t('dashboard.recentProjects')}</h3>
                        <button
                            class="view-all-btn"
                            onclick={() =>
                                navigateToTab(
                                    "projects",
                                    "Projects",
                                    "/projects",
                                    "m-project",
                                )}>{t('dashboard.viewAll')}</button
                        >
                    </div>

                    <div class="recent-list">
                        {#if recentItems.length > 0}
                            {#each recentItems as item (item.id)}
                                <button class="list-item" onclick={() => openItem(item)}>
                                    <div class="item-visual"><Building size={20} /></div>
                                    <div class="item-meta">
                                        <span class="item-title">{item.name}</span>
                                        <span class="item-subtitle"
                                            >{item.subtitle} • <span class={statusClass(item.status)}>{statusLabel(item.status)}</span></span
                                        >
                                    </div>
                                    <div class="item-arrow">
                                        <ChevronRight size={14} />
                                    </div>
                                </button>
                            {/each}
                        {:else}
                            <p class="empty-text">
                                {t('dashboard.noProjects')}
                            </p>
                        {/if}
                    </div>
                </div>

                <!-- Support Tickets Overview -->
                <div class="glass-card panel-card">
                    <div class="section-header-row">
                        <h3>{t('dashboard.activeTickets')}</h3>
                        <button
                            class="view-all-btn"
                            onclick={() =>
                                navigateToTab(
                                    "maintenance",
                                    "Tickets",
                                    "/maintenance",
                                    "m-ticket",
                                )}>{t('dashboard.manageTickets')}</button
                        >
                    </div>

                    <div class="recent-list">
                        {#if recentTickets.length > 0}
                            {#each recentTickets as ticket (ticket.id)}
                                <div class="list-item no-hover">
                                    <div class="item-visual"><TicketIcon size={20} /></div>
                                    <div class="item-meta">
                                        <span class="item-title">{ticket.title}</span>
                                        <span class="item-subtitle">
                                            <span class={statusClass(ticket.status)}>{statusLabel(ticket.status)}</span>
                                            {#if ticket.createdAt}
                                                • {new Date(ticket.createdAt).toLocaleDateString("id-ID")}
                                            {/if}
                                        </span>
                                    </div>
                                </div>
                            {/each}
                        {:else}
                            <p class="empty-text">
                                {t('dashboard.noTickets') || 'Tidak ada tiket maintenance aktif.'}
                            </p>
                        {/if}
                    </div>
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
        /* Layout adapts to the actual content width, not the viewport */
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

    /* Stats Grid */
    .stats-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 20px;
    }

    /* Collapse based on the content column, not the window size */
    @container (max-width: 820px) {
        .stats-grid {
            grid-template-columns: repeat(2, 1fr);
        }
    }
    @container (max-width: 460px) {
        .stats-grid {
            grid-template-columns: 1fr;
        }
    }

    .glass-card {
        background: var(--bg-window);
        backdrop-filter: blur(20px);
        -webkit-backdrop-filter: blur(20px);
        border: 1px solid var(--glass-border);
        border-radius: var(--radius-floating);
    }

    /* Dashboard Layout */
    .dashboard-layout {
        display: grid;
        grid-template-columns: 1.1fr 1fr;
        gap: 24px;
        align-items: start;
    }

    @container (max-width: 780px) {
        .dashboard-layout {
            grid-template-columns: 1fr;
        }
    }

    .left-section,
    .right-section {
        display: flex;
        flex-direction: column;
        gap: 24px;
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

    .panel-desc {
        font-size: calc(12px*var(--text-scale));
        color: var(--text-dim);
        margin-top: -8px;
    }

    /* Status Distribution List */
    .status-distribution-list {
        display: flex;
        flex-direction: column;
        gap: 16px;
        margin-top: 8px;
    }

    .dist-row {
        display: flex;
        flex-direction: column;
        gap: 6px;
    }

    .dist-labels {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: calc(12.5px*var(--text-scale));
        font-weight: 700;
    }

    .status-name {
        font-weight: 800;
    }

    .text-progress {
        color: var(--color-warning);
    }
    .text-planning {
        color: var(--accent-bright);
    }
    .text-completed {
        color: var(--color-success);
    }
    .text-onhold {
        color: var(--color-danger);
    }

    .status-count {
        color: var(--text-muted);
        font-size: calc(12px*var(--text-scale));
    }

    .progress-track {
        height: 6px;
        background: rgba(255, 255, 255, 0.05);
        border-radius: 3px;
        overflow: hidden;
    }

    .progress-bar {
        height: 100%;
        border-radius: 3px;
        transition: width 0.5s ease;
    }

    .progress-bar.in-progress {
        background: var(--color-warning);
    }
    .progress-bar.planning {
        background: var(--accent-bright);
    }
    .progress-bar.completed {
        background: var(--color-success);
    }
    .progress-bar.onhold {
        background: var(--color-danger);
    }

    /* Quick Actions */
    .quick-actions-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 12px;
    }

    .action-btn {
        background: rgba(255, 255, 255, 0.03);
        border: 1px solid var(--glass-border);
        border-radius: var(--radius-md);
        padding: 16px 12px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
        transition: all 0.2s;
        cursor: pointer;
    }

    .action-btn:hover {
        background: rgba(255, 255, 255, 0.08);
        transform: translateY(-2px);
    }

    .action-icon {
        width: 40px;
        height: 40px;
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: calc(18px*var(--text-scale));
    }

    .action-icon.project {
        background: var(--accent-dim);
    }
    .action-icon.contractor {
        background: rgba(94, 92, 230, 0.12);
    }
    .action-icon.ticket {
        background: color-mix(in srgb, var(--color-warning) 12%, transparent);
    }

    .action-btn span {
        font-size: calc(11.5px*var(--text-scale));
        font-weight: 700;
        color: var(--text-main);
        text-align: center;
    }

    /* Recent Lists */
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

    .view-all-btn:hover {
        text-decoration: underline;
    }

    .recent-list {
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

    .list-item.no-hover {
        cursor: default;
    }
    .list-item.no-hover:hover {
        background: rgba(255, 255, 255, 0.03);
        transform: none;
    }

    .item-visual {
        width: 32px;
        height: 32px;
        background: rgba(255, 255, 255, 0.05);
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: calc(14px*var(--text-scale));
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

    .item-arrow {
        color: var(--text-dim);
    }

    .status-active {
        color: var(--color-success);
        font-weight: 700;
    }
    .status-planning {
        color: var(--accent-bright);
        font-weight: 700;
    }
    .status-completed {
        color: var(--color-success);
        font-weight: 700;
    }
    .status-cancelled {
        color: var(--color-danger);
        font-weight: 700;
    }

    .empty-text {
        font-size: calc(12px*var(--text-scale));
        color: var(--text-dim);
        text-align: center;
        padding: 12px 0;
    }

    /* Animation Entry */
    .animate-up {
        animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }

    @keyframes slideUp {
        from {
            opacity: 0;
            transform: translateY(12px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
</style>
