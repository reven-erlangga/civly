<script lang="ts">
    import { fly } from "svelte/transition";
    import { colors } from "$lib/guidelines";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import { tabsState } from "$lib/stores/tabs.svelte";
    import { contextMenuState } from "../../../../core/context-menu/show/stores/context-menu.stores.svelte";
    import { uiState } from "$lib/stores/ui.svelte";
    import FilterTab from "$lib/components/atoms/FilterTab.svelte";
    import MainLayout from "$lib/layouts/MainLayout.svelte";
    import CreateProcurement from "../../create/Index.svelte";
    import EditProcurement from "../../edit/Index.svelte";
    import ProcurementCard from "./ProcurementCard.svelte";
    import StatCard from "$lib/components/molecules/StatCard.svelte";
    import type { Procurement } from "../../shared/types/procurement.type";
    import { createProcurementFetchStore } from "../stores/procurement-fetch.stores";
    import RemoveProcurement from "../../remove/Index.svelte";
    import { openConfirmDelete } from "../../remove/stores/remove-procurement.stores";
    import { t } from "$lib/utils/i18n";

    let { tab } = $props<{ tab: { path: string } }>();
    const fetchStore = createProcurementFetchStore();
    let showCreateModal = $state(false);
    let showEditModal = $state(false);
    let editingProcurement = $state<Procurement | null>(null);
    let projects = $state<Procurement[]>([]);
    let loading = $state(false);

    // Subscribe to store
    $effect(() => {
        const unsub = fetchStore.getData().subscribe((val) => {
            projects = val || [];
        });
        return () => unsub();
    });

    $effect(() => {
        const unsub = fetchStore.isLoading.subscribe((val) => {
            loading = val;
        });
        return () => unsub();
    });

    $effect(() => {
        fetchStore.loadAll();
    });

    function onCreated(project: Procurement) {
        showCreateModal = false;
        if (project && project.id) {
            openProject(project);
        }
    }

    function openProject(project: Procurement) {
        tabsState.openTab(
            `project-${project.id}`,
            project.name,
            `/procurement?id=${project.id}`,
            "m-project",
            { parentId: "procurement" },
        );
    }

    function handleContextMenu(e: MouseEvent, project: Procurement) {
        contextMenuState.show(e, project, [
            {
                label: t('procurement.open'),
                icon: "m-box",
                action: () => openProject(project),
            },
            {
                label: t('procurement.properties'),
                icon: "m-gear",
                action: () => uiState.openProperties({
                    id: project.id,
                    name: project.name,
                    status: project.status,
                    priority: project.priority,
                    budget: `Rp ${Number(project.budget).toLocaleString("id-ID")}`,
                    deadline: project.deadline,
                    officer: { name: project.officer?.name }
                }),
            },
            {
                label: t('procurement.edit'),
                icon: "m-edit",
                action: () => openEdit(project),
            },
            {
                label: t('procurement.auditLog'),
                icon: "m-list",
                action: () => openAuditLog(project),
            },
            { label: "divider" },
            {
                label: t('procurement.delete'),
                danger: true,
                icon: "m-trash",
                action: () => handleDelete(project),
            },
        ]);
    }

    function openEdit(project: Procurement) {
        editingProcurement = project;
        showEditModal = true;
    }

    function openAuditLog(project: Procurement) {
        tabsState.openTab("logs", "Log Aktivitas", "/logs", "m-list");
    }

    function handleDelete(project: Procurement) {
        openConfirmDelete(project);
    }

    let searchFilter = $state("");
    let statusFilter = $state("All");

    const filteredProjects = $derived(
        projects.filter((p) => {
            const q = searchFilter.toLowerCase();
            const matchesSearch =
                !q ||
                p.name.toLowerCase().includes(q) ||
                (p.description || "").toLowerCase().includes(q);
            const matchesStatus =
                statusFilter === "All" || p.status === statusFilter;
            return matchesSearch && matchesStatus;
        }),
    );

    const totalActive = $derived(
        projects.filter((p) => p.status === "Active").length,
    );
    const totalCompleted = $derived(
        projects.filter((p) => p.status === "Completed").length,
    );
</script>

<MainLayout>
    <div class="flex flex-col gap-5 w-full">
        <div class="flex items-end justify-between gap-4">
        <div class="flex flex-col gap-1.5">
            <h2
                class="text-[calc(24px*var(--text-scale))] font-black text-(--text-main) tracking-tighter m-0"
            >
                Procurement
            </h2>
            <p class="text-[calc(13px*var(--text-scale))] font-bold text-(--text-dim) m-0">
                Daftar proyek pengadaan.
            </p>
        </div>
        <Button
            variant="primary"
            size="md"
            onclick={() => (showCreateModal = true)}
            class="h-10 px-4 rounded-xl font-bold text-[calc(12px*var(--text-scale))] flex items-center gap-2 shrink-0 cursor-pointer"
        >
            <DynamicIcon name="plus" size={16} />
            {t('procurement.createTitle')}
        </Button>
    </div>

    {#if loading}
        <div class="text-center py-12 text-(--text-dim) font-bold text-[calc(13px*var(--text-scale))]">
            {t('procurement.loading')}
        </div>
    {:else}
        <div class="flex flex-wrap items-center gap-3">
            <div class="relative flex-1 min-w-[200px]">
                <input
                    type="text"
                    placeholder={t('procurement.searchPlaceholder')}
                    bind:value={searchFilter}
                    class="w-full h-[38px] pl-9 pr-3.5 rounded-xl border-1.5 border-(--glass-border) bg-(--bg-card) text-(--text-main) text-[calc(13px*var(--text-scale))] font-semibold outline-none focus:border-(--accent) placeholder:text-(--text-dim)"
                />
                <div class="absolute left-3 top-1/2 -translate-y-1/2 text-(--text-dim) pointer-events-none">
                    <DynamicIcon name="m-search" size={15} />
                </div>
            </div>
            <div class="flex gap-1.5 overflow-x-auto">
                {#each ["All", "Draft", "Active", "Completed", "Cancelled"] as opt}
                    <FilterTab
                        label={opt === "All" ? t('procurement.allStatus') : opt}
                        active={statusFilter === opt}
                        onselect={() => (statusFilter = opt)}
                    />
                {/each}
            </div>
        </div>

        <div class="grid grid-cols-3 gap-[14px]">
            <StatCard label={t('procurement.totalProjects')} value={String(projects.length)} color="var(--accent)" />
            <StatCard label="Active" value={String(totalActive)} color="var(--color-success)" />
            <StatCard label="Completed" value={String(totalCompleted)} color={colors.accentBright} />
        </div>

        <!-- Card Grid View -->
        <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-[14px]">
            {#each filteredProjects as project (project.id)}
                <ProcurementCard
                    {project}
                    onOpen={openProject}
                    onContextMenu={handleContextMenu}
                />
            {:else}
                <div
                    class="col-span-full flex flex-col items-center justify-center py-16 text-(--text-dim) gap-3"
                >
                    <DynamicIcon name="m-box" size={32} />
                    <p class="text-[calc(14px*var(--text-scale))] font-bold">{t('procurement.empty')}</p>
                </div>
            {/each}
        </div>
    {/if}
    </div>
</MainLayout>

<CreateProcurement
    bind:show={showCreateModal}
    onClose={() => (showCreateModal = false)}
    onSaved={onCreated}
/>

<EditProcurement
    bind:show={showEditModal}
    procurement={editingProcurement}
    onClose={() => { showEditModal = false; editingProcurement = null; }}
    onSaved={(updated: Procurement) => {
        showEditModal = false;
        editingProcurement = null;
        fetchStore.updateInList(updated);
    }}
/>

<RemoveProcurement {fetchStore} />
