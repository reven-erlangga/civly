<script lang="ts">
    import { fly } from "svelte/transition";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import { tabsState } from "$lib/stores/tabs.svelte";
    import { contextMenuState } from "../../../core/context-menu/stores/context-menu.stores.svelte";
    import { uiState } from "$lib/stores/ui.svelte";
    import FilterTab from "$lib/components/atoms/FilterTab.svelte";
    import ProcurementFormModal from "../components/ProcurementFormModal.svelte";
    import type { Procurement } from "../types/procurement.type";
    import { createProcurementFetchStore } from "../stores/procurement-fetch.stores";
    import { t } from "$lib/utils/i18n";

    let { tab } = $props<{ tab: { path: string } }>();
    const fetchStore = createProcurementFetchStore();
    let showCreateModal = $state(false);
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

    function onCreated(procurement: Procurement) {
        showCreateModal = false;
        tabsState.openTab(
            `project-${procurement.id}`,
            procurement.name,
            `/procurement?id=${procurement.id}`,
            "m-project",
            { parentId: "procurement" },
        );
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
                label: "Buka Proyek",
                icon: "m-box",
                action: () => openProject(project),
            },
            {
                label: "Properties",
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
                label: "Salin ID",
                icon: "m-copy",
                action: () => navigator.clipboard.writeText(project.id),
            },
        ]);
    }

    function getStatusColor(status: string) {
        const map: Record<string, string> = {
            Draft: "#8e8e93",
            Active: "#0a84ff",
            Completed: "#30d158",
            Cancelled: "#ff453a",
        };
        return map[status] || "#8e8e93";
    }

    function getPriorityColor(priority: string) {
        const map: Record<string, string> = {
            High: "#ff453a",
            Medium: "#ff9f0a",
            Low: "#30d158",
        };
        return map[priority] || "#8e8e93";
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

<div
    class="flex flex-col gap-5 w-full max-w-[1000px]"
    in:fly={{ y: 10, duration: 220 }}
>
    <div class="flex items-end justify-between gap-4">
        <div class="flex flex-col gap-1.5">
            <h2
                class="text-2xl font-black text-(--text-main) tracking-tighter m-0"
            >
                Procurement
            </h2>
            <p class="text-[13px] font-bold text-(--text-dim) m-0">
                Daftar proyek pengadaan.
            </p>
        </div>
        <Button
            variant="primary"
            size="md"
            onclick={() => (showCreateModal = true)}
            class="h-10 px-4 rounded-xl font-bold text-xs flex items-center gap-2 shrink-0 cursor-pointer"
        >
            <DynamicIcon name="plus" size={16} />
            + Buat Proyek
        </Button>
    </div>

    {#if loading}
        <div class="text-center py-12 text-(--text-dim) font-bold text-[13px]">
            Memuat data...
        </div>
    {:else}
        <div class="flex flex-wrap items-center gap-3">
            <input
                type="text"
                placeholder={t('procurement.searchPlaceholder')}
                bind:value={searchFilter}
                class="flex-1 min-w-[200px] h-[38px] px-3.5 rounded-xl border-1.5 border-(--glass-border) bg-(--bg-card) text-(--text-main) text-[13px] font-semibold outline-none focus:border-(--accent)"
            />
            <div class="flex gap-1.5 overflow-x-auto">
                {#each ["All", "Draft", "Active", "Completed", "Cancelled"] as opt}
                    <FilterTab
                        label={opt === "All" ? "Semua Status" : opt}
                        active={statusFilter === opt}
                        onselect={() => (statusFilter = opt)}
                    />
                {/each}
            </div>
        </div>

        <div class="grid grid-cols-3 gap-[14px]">
            <div class="glass-card p-4 rounded-2xl flex flex-col gap-1">
                <span class="text-[11px] font-bold text-(--text-dim) uppercase"
                    >Total Proyek</span
                >
                <span class="text-[24px] font-black text-(--accent)"
                    >{projects.length}</span
                >
            </div>
            <div class="glass-card p-4 rounded-2xl flex flex-col gap-1">
                <span class="text-[11px] font-bold text-(--text-dim) uppercase"
                    >Active</span
                >
                <span class="text-[24px] font-black text-[#30d158]"
                    >{totalActive}</span
                >
            </div>
            <div class="glass-card p-4 rounded-2xl flex flex-col gap-1">
                <span class="text-[11px] font-bold text-(--text-dim) uppercase"
                    >Completed</span
                >
                <span class="text-[24px] font-black text-[#0a84ff]"
                    >{totalCompleted}</span
                >
            </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-[14px]">
            {#each filteredProjects as project (project.id)}
                <div
                    class="glass-card p-4 rounded-2xl flex flex-col gap-3.5 text-left cursor-pointer transition-all duration-[200ms] ease-out hover:-translate-y-0.5"
                    onclick={() => openProject(project)}
                    role="button"
                    tabindex="0"
                    onkeydown={(e) => e.key === "Enter" && openProject(project)}
                    oncontextmenu={(e) => handleContextMenu(e, project)}
                >
                    <div class="flex flex-col gap-1.5">
                        <div class="flex items-center gap-2">
                            <span
                                class="text-[10px] font-extrabold uppercase rounded-md px-2 py-0.5"
                                style="background: {getStatusColor(
                                    project.status,
                                )}20; color: {getStatusColor(project.status)}"
                                >{project.status}</span
                            >
                            <span
                                class="text-[10px] font-extrabold uppercase rounded-md px-2 py-0.5"
                                style="background: {getPriorityColor(
                                    project.priority,
                                )}20; color: {getPriorityColor(
                                    project.priority,
                                )}">{project.priority}</span
                            >
                        </div>
                        <h3
                            class="text-[14px] font-extrabold text-(--text-main) m-0 leading-tight"
                        >
                            {project.name}
                        </h3>
                        <p
                            class="text-[12px] font-semibold text-(--text-dim) m-0 line-clamp-2"
                        >
                            {project.description || "-"}
                        </p>
                    </div>
                    <div
                        class="flex items-center justify-between text-[11px] font-bold text-(--text-dim)"
                    >
                        <span>{project.client?.name || "-"}</span>
                        <span>{project.deadline || "-"}</span>
                    </div>
                    <div class="flex items-center gap-2 justify-between">
                        <span class="text-[11px] font-bold text-(--text-dim)"
                            >Kode: {project.code}</span
                        >
                        <span
                            class="text-[11px] font-extrabold text-(--text-muted)"
                            >Rp {Number(project.budget).toLocaleString(
                                "id-ID",
                            )}</span
                        >
                    </div>
                </div>
            {:else}
                <div
                    class="col-span-full flex flex-col items-center justify-center py-16 text-(--text-dim) gap-3"
                >
                    <DynamicIcon name="m-box" size={32} />
                    <p class="text-sm font-bold">{t('procurement.empty')}</p>
                </div>
            {/each}
        </div>
    {/if}
</div>

<ProcurementFormModal
    bind:show={showCreateModal}
    onClose={() => (showCreateModal = false)}
    onSaved={onCreated}
/>
