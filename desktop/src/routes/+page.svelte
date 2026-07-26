<script lang="ts">
    import { projectsState } from "$lib/stores/projects.svelte";
    import { companiesState } from "$lib/stores/companies.svelte";
    import { tabsState } from "$lib/stores/tabs.svelte";

    // Mock ticket data for dashboard overview
    const mockTickets = [
        {
            id: "TCK-001",
            title: "Masalah Koneksi WiFi Lantai 2",
            status: "In Progress",
            priority: "High",
        },
        {
            id: "TCK-002",
            title: "AC Ruang Meeting Utama Mati",
            status: "Open",
            priority: "High",
        },
        {
            id: "TCK-003",
            title: "Lisensi Figma Expired",
            status: "Resolved",
            priority: "Medium",
        },
    ];

    // Derived stats from live stores
    let totalProjects = $derived(projectsState.projects.length);
    let activeProjects = $derived(
        projectsState.projects.filter(
            (p) => p.status === "In Progress" || p.status === "Planning",
        ).length,
    );
    let totalCompanies = $derived(companiesState.companies.length);

    let completedProjectsCount = $derived(
        projectsState.projects.filter((p) => p.status === "Completed").length,
    );
    let inProgressCount = $derived(
        projectsState.projects.filter((p) => p.status === "In Progress").length,
    );
    let planningCount = $derived(
        projectsState.projects.filter((p) => p.status === "Planning").length,
    );
    let onHoldCount = $derived(
        projectsState.projects.filter((p) => p.status === "On Hold").length,
    );

    // Get Contractor name helper
    function getCompanyName(companyId: string, defaultName: string) {
        return companiesState.getCompanyName(companyId, defaultName);
    }

    // Navigation actions
    function navigateToTab(
        id: string,
        name: string,
        path: string,
        icon: string,
    ) {
        tabsState.openTab(id, name, path, icon);
    }

    function openProjectDetail(project: any) {
        tabsState.openTab(
            `project-${project.id}`,
            project.name,
            `/projects?id=${project.id}`,
            "m-project",
        );
    }
</script>

<div class="dashboard-view animate-up">
    <!-- Header Section -->
    <div class="header-section">
        <h1>Overview</h1>
        <p class="subtitle">
            Monitor ekosistem proyek sipil, kontraktor, dan kendala operasional
            Anda.
        </p>
    </div>

    <!-- Live Stats Grid -->
    <div class="stats-grid">
        <div class="stat-card glass-card">
            <span class="label">Total Proyek</span>
            <div class="val-row">
                <span class="value">{totalProjects}</span>
                <span class="trend up">Live</span>
            </div>
            <p class="stat-desc">Semua proyek konstruksi yang tercatat.</p>
        </div>
        <div class="stat-card glass-card">
            <span class="label">Proyek Aktif</span>
            <div class="val-row">
                <span class="value">{activeProjects}</span>
                <span class="trend progress-trend">Running</span>
            </div>
            <p class="stat-desc">Proyek berstatus In Progress atau Planning.</p>
        </div>
        <div class="stat-card glass-card">
            <span class="label">Kontraktor Mitra</span>
            <div class="val-row">
                <span class="value">{totalCompanies}</span>
                <span class="trend partner-trend">Aktif</span>
            </div>
            <p class="stat-desc">Perusahaan konstruksi terintegrasi.</p>
        </div>
        <div class="stat-card glass-card">
            <span class="label">Support Tickets</span>
            <div class="val-row">
                <span class="value">2</span>
                <span class="trend ticket-trend">Outstanding</span>
            </div>
            <p class="stat-desc">Laporan fasilitas & kendala belum selesai.</p>
        </div>
    </div>

    <!-- Layout Grid for Analytics & Content -->
    <div class="dashboard-layout">
        <!-- Left Side: Project Status & Quick Actions -->
        <div class="left-section">
            <!-- Project Status Analytics Card -->
            <div class="glass-card panel-card">
                <h3>Analisis Distribusi Proyek</h3>
                <p class="panel-desc">
                    Perkembangan status seluruh proyek berjalan.
                </p>

                <div class="status-distribution-list">
                    <div class="dist-row">
                        <div class="dist-labels">
                            <span class="status-name text-progress"
                                >In Progress</span
                            >
                            <span class="status-count"
                                >{inProgressCount} proyek</span
                            >
                        </div>
                        <div class="progress-track">
                            <div
                                class="progress-bar in-progress"
                                style="width: {totalProjects > 0
                                    ? (inProgressCount / totalProjects) * 100
                                    : 0}%"
                            ></div>
                        </div>
                    </div>

                    <div class="dist-row">
                        <div class="dist-labels">
                            <span class="status-name text-planning"
                                >Planning</span
                            >
                            <span class="status-count"
                                >{planningCount} proyek</span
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
                                >Completed</span
                            >
                            <span class="status-count"
                                >{completedProjectsCount} proyek</span
                            >
                        </div>
                        <div class="progress-track">
                            <div
                                class="progress-bar completed"
                                style="width: {totalProjects > 0
                                    ? (completedProjectsCount / totalProjects) *
                                      100
                                    : 0}%"
                            ></div>
                        </div>
                    </div>

                    <div class="dist-row">
                        <div class="dist-labels">
                            <span class="status-name text-onhold">On Hold</span>
                            <span class="status-count"
                                >{onHoldCount} proyek</span
                            >
                        </div>
                        <div class="progress-track">
                            <div
                                class="progress-bar onhold"
                                style="width: {totalProjects > 0
                                    ? (onHoldCount / totalProjects) * 100
                                    : 0}%"
                            ></div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Quick Actions Panel -->
            <div class="glass-card panel-card">
                <h3>Quick Actions</h3>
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
                        <div class="action-icon project">🏢</div>
                        <span>Kelola Proyek</span>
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
                        <div class="action-icon contractor">👷</div>
                        <span>Tambah Kontraktor</span>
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
                        <div class="action-icon ticket">🎫</div>
                        <span>Buat Ticket Support</span>
                    </button>
                </div>
            </div>
        </div>

        <!-- Right Side: Recent Projects & Tickets -->
        <div class="right-section">
            <!-- Recent Projects List -->
            <div class="glass-card panel-card">
                <div class="section-header-row">
                    <h3>Proyek Terbaru</h3>
                    <button
                        class="view-all-btn"
                        onclick={() =>
                            navigateToTab(
                                "projects",
                                "Projects",
                                "/projects",
                                "m-project",
                            )}>Lihat Semua</button
                    >
                </div>

                <div class="recent-list">
                    {#if projectsState.projects.length > 0}
                        {#each projectsState.projects.slice(0, 3) as p}
                            <button
                                class="list-item"
                                onclick={() => openProjectDetail(p)}
                            >
                                <div class="item-visual">🏗️</div>
                                <div class="item-meta">
                                    <span class="item-title">{p.name}</span>
                                    <span class="item-subtitle"
                                        >{getCompanyName(
                                            p.companyId,
                                            p.company,
                                        )} • Status: {p.status}</span
                                    >
                                </div>
                                <div class="item-arrow">
                                    <svg
                                        viewBox="0 0 24 24"
                                        width="14"
                                        height="14"
                                        fill="none"
                                        stroke="currentColor"
                                        stroke-width="2.5"
                                        ><polyline points="9 18 15 12 9 6"
                                        ></polyline></svg
                                    >
                                </div>
                            </button>
                        {/each}
                    {:else}
                        <p class="empty-text">
                            Belum ada proyek konstruksi terdaftar.
                        </p>
                    {/if}
                </div>
            </div>

            <!-- Support Tickets Overview -->
            <div class="glass-card panel-card">
                <div class="section-header-row">
                    <h3>Tiket Kendala Aktif</h3>
                    <button
                        class="view-all-btn"
                        onclick={() =>
                            navigateToTab(
                                "maintenance",
                                "Tickets",
                                "/maintenance",
                                "m-ticket",
                            )}>Kelola Tiket</button
                    >
                </div>

                <div class="recent-list">
                    {#each mockTickets as t}
                        <div class="list-item non-clickable">
                            <div class="item-visual ticket">🎫</div>
                            <div class="item-meta">
                                <span class="item-title">{t.title}</span>
                                <span class="item-subtitle"
                                    >Prioritas: <span
                                        class="p-color-{t.priority.toLowerCase()}"
                                        >{t.priority}</span
                                    ></span
                                >
                            </div>
                            <span
                                class="status-pill status-{t.status
                                    .toLowerCase()
                                    .replace(' ', '-')}">{t.status}</span
                            >
                        </div>
                    {/each}
                </div>
            </div>
        </div>
    </div>
</div>

<style>
    .dashboard-view {
        display: flex;
        flex-direction: column;
        gap: 32px;
        max-width: 1000px;
        width: 100%;
    }

    .header-section h1 {
        font-size: 24px;
        font-weight: 900;
        letter-spacing: -0.02em;
        margin-bottom: 4px;
        color: var(--text-main);
    }
    .subtitle {
        color: var(--text-dim);
        font-size: 13px;
    }

    /* Stats Grid */
    .stats-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 20px;
    }

    @media (max-width: 900px) {
        .stats-grid {
            grid-template-columns: repeat(2, 1fr);
        }
    }

    .stat-card {
        padding: 20px;
        border-radius: var(--radius-floating);
        display: flex;
        flex-direction: column;
        gap: 6px;
    }

    .stat-card .label {
        font-size: 11px;
        font-weight: 800;
        color: var(--text-dim);
        text-transform: uppercase;
        letter-spacing: 0.08em;
    }

    .val-row {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        margin-top: 4px;
    }

    .val-row .value {
        font-size: 32px;
        font-weight: 800;
        color: #fff;
    }

    .trend {
        font-size: 10px;
        font-weight: 800;
        padding: 3px 8px;
        border-radius: 20px;
        background: rgba(255, 255, 255, 0.05);
        text-transform: uppercase;
        letter-spacing: 0.05em;
    }

    .trend.up {
        color: #30d158;
        background: rgba(48, 209, 88, 0.12);
    }
    .trend.progress-trend {
        color: #0a84ff;
        background: rgba(10, 132, 255, 0.12);
    }
    .trend.partner-trend {
        color: #5e5ce6;
        background: rgba(94, 92, 230, 0.12);
    }
    .trend.ticket-trend {
        color: #ff9f0a;
        background: rgba(255, 159, 10, 0.12);
    }

    .stat-desc {
        font-size: 11px;
        color: var(--text-dim);
        margin-top: 4px;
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

    @media (max-width: 850px) {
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
        font-size: 16px;
        font-weight: 800;
        color: var(--text-main);
        letter-spacing: -0.01em;
    }

    .panel-desc {
        font-size: 12px;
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
        font-size: 12.5px;
        font-weight: 700;
    }

    .status-name {
        font-weight: 800;
    }

    .text-progress {
        color: #ff9f0a;
    }
    .text-planning {
        color: #0a84ff;
    }
    .text-completed {
        color: #30d158;
    }
    .text-onhold {
        color: #ff453a;
    }

    .status-count {
        color: var(--text-muted);
        font-size: 12px;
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
        background: #ff9f0a;
    }
    .progress-bar.planning {
        background: #0a84ff;
    }
    .progress-bar.completed {
        background: #30d158;
    }
    .progress-bar.onhold {
        background: #ff453a;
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
        font-size: 18px;
    }

    .action-icon.project {
        background: rgba(10, 132, 255, 0.12);
    }
    .action-icon.contractor {
        background: rgba(94, 92, 230, 0.12);
    }
    .action-icon.ticket {
        background: rgba(255, 159, 10, 0.12);
    }

    .action-btn span {
        font-size: 11.5px;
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
        font-size: 12px;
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

    .list-item:hover:not(.non-clickable) {
        background: rgba(255, 255, 255, 0.08);
        transform: translateX(4px);
    }

    .list-item.non-clickable {
        cursor: default;
    }

    .item-visual {
        width: 32px;
        height: 32px;
        background: rgba(255, 255, 255, 0.05);
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 14px;
    }

    .item-visual.ticket {
        background: rgba(255, 159, 10, 0.1);
    }

    .item-meta {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
    }

    .item-title {
        font-size: 13px;
        font-weight: 700;
        color: var(--text-main);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .item-subtitle {
        font-size: 11px;
        color: var(--text-dim);
    }

    .item-arrow {
        color: var(--text-dim);
    }

    .status-pill {
        padding: 3px 8px;
        border-radius: 6px;
        font-size: 10px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.05em;
    }

    .status-pill.status-open {
        background: rgba(10, 132, 255, 0.1);
        color: #0a84ff;
    }
    .status-pill.status-in-progress {
        background: rgba(255, 159, 10, 0.1);
        color: #ff9f0a;
    }
    .status-pill.status-resolved {
        background: rgba(48, 209, 88, 0.1);
        color: #30d158;
    }

    .p-color-high {
        color: #ff453a;
        font-weight: 750;
    }
    .p-color-medium {
        color: #ff9f0a;
        font-weight: 750;
    }
    .p-color-low {
        color: #30d158;
        font-weight: 750;
    }

    .empty-text {
        font-size: 12px;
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
