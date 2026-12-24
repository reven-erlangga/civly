<script lang="ts">
    import { fly } from "svelte/transition";
    import { Button, DynamicIcon, FilterTab, Skeleton } from "$lib/components/atoms";
    import { colors } from "$lib/guidelines";
    import { openPage } from "$lib/navigation/open-page";
    import { contextMenuState } from "../../../../core/context-menu/stores/context-menu.stores.svelte";
    import { uiState } from "$lib/stores/ui/ui.svelte";
    import CreateProcurement from "../../create/Index.svelte";
    import EditProcurement from "../../edit/Index.svelte";
    import ProcurementCard from "./ProcurementCard.svelte";
    import { StatCard } from "$lib/components/molecules";
    import type { Procurement } from "../../shared/types/procurement.type";
    import { createProcurementFetchStore } from "../stores/procurement-fetch.stores";
    import { createProcurementListStore } from "../stores/procurement-list.stores";
    import RemoveProcurement from "../../remove/Index.svelte";
    import { openConfirmDelete } from "../../remove/stores/remove-procurement.stores";
    import { t, getLocaleTag } from "$lib/utils/i18n";

    let { tab } = $props<{ tab: { path: string } }>();
    const fetchStore = createProcurementFetchStore();
    const listStore = createProcurementListStore();
    const {
        items: projects,
        total,
        activeCount: totalActive,
        completedCount: totalCompleted,
        loading,
        hasMore,
        error: listError,
    } = listStore;

    let showCreateModal = $state(false);
    let showEditModal = $state(false);
    let editingProcurement = $state<Procurement | null>(null);

    $effect(() => {
        listStore.load(true);
    });

    function onCreated(project: Procurement) {
        showCreateModal = false;
        if (project && project.id) {
            openProject(project);
        }
    }

    function openProject(project: Procurement) {
        openPage("procurement", {
            tabId: `procurement-${project.id}`,
            title: project.name,
            path: `/procurement?id=${project.id}`,
            parentId: "procurement",
        });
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
                    budget: `Rp ${Number(project.budget).toLocaleString(getLocaleTag())}`,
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
        openPage("logs");
    }

    function handleDelete(project: Procurement) {
        openConfirmDelete(project);
    }

    let searchFilter = $state("");
    let statusFilter = $state("All");

    function handleSearchInput(value: string) {
        searchFilter = value;
        listStore.setQuery(value);
    }

    function handleStatusFilter(value: string) {
        statusFilter = value;
        listStore.setStatus(value);
    }
</script>

<div class="flex flex-col gap-5 w-full">
        <div class="flex items-end justify-between gap-4">
        <div class="flex flex-col gap-1.5">
            <h2
                class="text-[calc(24px*var(--text-scale))] font-black text-(--text-main) tracking-tighter m-0"
            >
                Procurement
            </h2>
            <p class="text-[calc(13px*var(--text-scale))] font-bold text-(--text-dim) m-0">{t('procurement.listHeading')}</p>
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

    {#if $loading}
        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3" aria-busy="true" aria-label={t('procurement.loading')}>
            {#each Array(6) as _}
                <div class="rounded-[16px] border border-(--glass-border) p-4 flex flex-col gap-3">
                    <Skeleton variant="text" class="w-1/2" />
                    <Skeleton variant="text" class="w-3/4" />
                    <Skeleton class="h-2 w-full" radius="999px" />
                    <div class="flex gap-2">
                        <Skeleton class="h-6 w-20" radius="8px" />
                        <Skeleton class="h-6 w-16" radius="8px" />
                    </div>
                </div>
            {/each}
        </div>
    {:else}
        <div class="flex flex-wrap items-center gap-3">
            <div class="relative flex-1 min-w-[200px]">
                <input
                    type="text"
                    placeholder={t('procurement.searchPlaceholder')}
                    bind:value={searchFilter}
                    oninput={(e) => handleSearchInput(e.currentTarget.value)}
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
                        onselect={() => handleStatusFilter(opt)}
                    />
                {/each}
            </div>
        </div>

        <div class="grid grid-cols-3 gap-[14px]">
            <StatCard label={t('procurement.totalProjects')} value={String($total)} color="var(--accent)" />
            <StatCard label="Active" value={String($totalActive)} color="var(--color-success)" />
            <StatCard label="Completed" value={String($totalCompleted)} color={colors.accentBright} />
        </div>

        <!-- Card Grid View -->
        <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-[14px]">
            {#each $projects as project (project.id)}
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
            {#if $listError}
                <p class="col-span-full text-center py-2 text-[calc(12px*var(--text-scale))] text-(--color-danger)">
                    {$listError}
                </p>
            {/if}
            {#if $hasMore}
                <div class="col-span-full flex justify-center pt-1">
                    <Button
                        variant="ghost"
                        size="sm"
                        onclick={() => listStore.loadMore()}
                        disabled={$loading}
                    >
                        {t('common.loadMore')} ({$projects.length}/{$total})
                    </Button>
                </div>
            {/if}
        </div>
    {/if}
    </div>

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
