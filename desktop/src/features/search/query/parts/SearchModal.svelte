<script lang="ts">
    import { uiState } from "$lib/stores/ui.svelte";
    import { tabsState } from "$lib/stores/tabs.svelte";
    import { t } from "$lib/utils/i18n";
    import { fade, scale } from "svelte/transition";
    import Input from "$lib/components/atoms/Input.svelte";
    import { projectsState } from "$lib/stores/projects.svelte";
    import { companiesState } from "$lib/stores/companies.svelte";
    import { createProcurementFetchStore } from "../../../management/procurement/read/stores/procurement-fetch.stores";
    import { projectListStore } from "../../../management/project/read/stores/project-list.stores";
    import {
        fetchSmartSearch,
        type SearchResult as BackendResult,
    } from "../services/search.service";
    import { navigationState } from "../stores/navigation.stores";
    import { keyboardState } from "../stores/keyboard.stores.svelte";

    const procurementFetchStore = createProcurementFetchStore();
    const procurementData = procurementFetchStore.data;

    // Refresh real data whenever the search dialog opens
    $effect(() => {
        if (uiState.showSearch) {
            procurementFetchStore.loadAll().catch(() => {});
            projectListStore.loadProjects().catch(() => {});
        }
    });

    function portal(node: HTMLElement) {
        document.body.appendChild(node);
        return {
            destroy() {
                if (node.parentNode === document.body) {
                    document.body.removeChild(node);
                }
            },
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
        ChevronRight,
        Building,
        LoaderCircle,
    } from "@lucide/svelte";

    let inputValue = $state("");
    let searchQuery = $state("");
    let debounceTimer: any = null;
    let isSearchingBackend = $state(false);
    let backendResults = $state<any[]>([]);
    let inputComponent = $state<any>(null);

    $effect(() => {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            searchQuery = inputValue;
            keyboardState.resetIndex();
        }, 150);
        return () => {
            if (debounceTimer) clearTimeout(debounceTimer);
        };
    });

    type SearchResultItem = {
        id: string;
        name: string;
        category: string;
        icon: string;
        action: () => void;
    };

    // === Local search ============================================================
    const localResults = $derived.by<SearchResultItem[]>(() => {
        const query = searchQuery.toLowerCase().trim();
        const results: SearchResultItem[] = [];

        if (!query) {
            // Default navigation suggestions
            results.push(...navigationState.defaultItems);
        } else {
            // Filter navigation items by query
            results.push(...navigationState.getFilteredItems(query));

            // Search companies locally
            for (const company of companiesState.companies) {
                const nameMatch = company.name.toLowerCase().includes(query);
                const emailMatch = (company.email || "")
                    .toLowerCase()
                    .includes(query);
                const picMatch = company.pic?.toLowerCase().includes(query);
                if (nameMatch || emailMatch || picMatch) {
                    results.push({
                        id: `company-${company.id}`,
                        name: company.name,
                        category: t("search.navigation"),
                        icon: "box",
                        action: () => {
                            tabsState.openTab(
                                "companies",
                                "Company",
                                "/companies",
                                "m-box",
                            );
                        },
                    });
                }
            }

            // Search procurements from the real store (local SQLite + backend)
            const procurements = $procurementData ?? [];
            for (const project of procurements) {
                const projMatch =
                    project.name.toLowerCase().includes(query) ||
                    (project.description || "").toLowerCase().includes(query) ||
                    (project.serviceProvider || "").toLowerCase().includes(query) ||
                    (project.officer?.name || "").toLowerCase().includes(query);

                if (projMatch) {
                    results.push({
                        id: `procurement-${project.id}`,
                        name: project.name,
                        category: t("search.projects"),
                        icon: "project",
                        action: () => {
                            tabsState.openTab(
                                `procurement-${project.id}`,
                                project.name,
                                `/procurement?id=${project.id}`,
                                "m-box",
                            );
                        },
                    });
                }
            }

            // Search projects from the real store (GraphQL backend)
            const projects = $projectListStore.projects ?? [];
            for (const project of projects) {
                const projMatch =
                    project.name.toLowerCase().includes(query) ||
                    (project.description || "").toLowerCase().includes(query) ||
                    (project.serviceProvider || "").toLowerCase().includes(query);

                if (projMatch) {
                    results.push({
                        id: `project-${project.id}`,
                        name: project.name,
                        category: t("search.projects"),
                        icon: "project",
                        action: () => {
                            tabsState.openTab(
                                `project-${project.id}`,
                                project.name,
                                `/projects?id=${project.id}`,
                                "m-project",
                            );
                        },
                    });
                }
            }

            // Search files of visited procurements (local attachments only)
            for (const project of projectsState.projects) {
                const projMatch =
                    project.name.toLowerCase().includes(query) ||
                    project.description.toLowerCase().includes(query) ||
                    project.company.toLowerCase().includes(query) ||
                    project.manager.name.toLowerCase().includes(query);

                if (projMatch) {
                    results.push({
                        id: `project-${project.id}`,
                        name: project.name,
                        category: t("search.projects"),
                        icon: "project",
                        action: () => {
                            tabsState.openTab(
                                "projects",
                                "Projects",
                                `/projects?id=${project.id}`,
                                "m-project",
                            );
                        },
                    });
                }

                // Search project files (including OCR text)
                for (const file of project.files) {
                    const nameMatch = file.name.toLowerCase().includes(query);
                    const ocrMatch =
                        file.ocrText &&
                        file.ocrText.toLowerCase().includes(query);
                    const contentMatch =
                        file.content &&
                        file.content.toLowerCase().includes(query);

                    if (nameMatch || ocrMatch || contentMatch) {
                        let snippet = "";
                        if (ocrMatch || contentMatch) {
                            const text = file.ocrText || file.content || "";
                            const idx = text.toLowerCase().indexOf(query);
                            const start = Math.max(0, idx - 30);
                            const end = Math.min(
                                text.length,
                                idx + query.length + 40,
                            );
                            snippet = `...${text.slice(start, end).replace(/\s+/g, " ")}...`;
                        }

                        results.push({
                            id: `file-${project.id}-${file.name}`,
                            name: `${file.name} (${project.name})`,
                            category: snippet
                                ? `${t("search.contentMatch")}: "${snippet}"`
                                : t("search.projectFiles"),
                            icon: "file",
                            action: () => {
                                tabsState.openTab(
                                    "projects",
                                    "Projects",
                                    `/projects?id=${project.id}&previewFile=${file.name}`,
                                    "m-project",
                                );
                            },
                        });
                    }
                }
            }
        }

        return results;
    });

    // === Backend search (only when backend is connected) =====================================
    $effect(() => {
        if (
            searchQuery.length >= 2 &&
            uiState.isBackendConnected &&
            uiState.serverUrl
        ) {
            isSearchingBackend = true;
            fetchSmartSearch(uiState.serverUrl, searchQuery)
                .then((results: BackendResult[]) => {
                    backendResults = results.map((r) => ({
                        id: r.id,
                        name: r.title,
                        category: r.subtitle
                            ? `${r.category} — ${r.subtitle}`
                            : r.category,
                        icon: r.icon || "file",
                        action: () =>
                            tabsState.openTab(r.id, r.title, r.path, r.icon),
                    }));
                })
                .catch(() => {
                    backendResults = [];
                })
                .finally(() => {
                    isSearchingBackend = false;
                });
        } else {
            backendResults = [];
            isSearchingBackend = false;
        }
    });

    // Combined results: local first, backend appended
    const allResults = $derived([...localResults, ...backendResults]);

    // Focus input when modal opens
    $effect(() => {
        if (uiState.showSearch && inputComponent) {
            setTimeout(() => inputComponent.focus(), 50);
        }
    });
</script>

<svelte:window onkeydown={(e) => keyboardState.handleKeyDown(e, allResults)} />

{#if uiState.showSearch}
    <div
        use:portal
        class="fixed inset-0 bg-black/40 backdrop-blur-md z-[1000000] flex justify-center pt-[10vh]"
        transition:fade={{ duration: 150 }}
        onmousedown={() => uiState.closeSearch()}
        role="presentation"
    >
        <div
            class="floating-glass w-full max-w-[640px] h-fit flex flex-col overflow-hidden"
            transition:scale={{ start: 0.98, duration: 150 }}
            onmousedown={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            tabindex="0"
        >
            <div class="p-6 border-b border-[var(--glass-border)]">
                <Input
                    bind:this={inputComponent}
                    bind:value={inputValue}
                    onkeydown={(e) => keyboardState.handleKeyDown(e, allResults)}
                    placeholder={t("search.placeholder")}
                    class="[&>div]:!h-14 [&>div]:!px-6 [&_input]:!text-[calc(17px*var(--text-scale))]"
                >
                    {#snippet prefix()}
                        <Search size="20" class="!text-[var(--accent)]" />
                    {/snippet}
                    {#snippet suffix()}
                        <div class="text-[calc(10px*var(--text-scale))] font-black text-[var(--text-dim)] bg-[var(--bg-card)] px-2.5 py-1 rounded-lg border border-[var(--glass-border)]">{t("search.esc")}</div>
                    {/snippet}
                </Input>
            </div>

            <div class="max-h-[480px] overflow-y-auto px-4 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {#if isSearchingBackend && allResults.length === 0}
                    <div class="flex items-center justify-center gap-2.5 p-5 text-[calc(13px*var(--text-scale))] font-bold text-[var(--text-dim)]">
                        <LoaderCircle size="18" class="animate-spin" />
                        <span>{t("search.searchingServer")}</span>
                    </div>
                {/if}

                {#if allResults.length > 0}
                    <div class="text-[calc(11px*var(--text-scale))] font-extrabold text-[var(--text-dim)] uppercase tracking-[0.12em] px-4 pt-3 pb-2">{t("search.suggestions")}</div>
                    <div class="flex flex-col gap-1 pb-3">
                        {#each allResults as result, idx}
                            <button
                                class="group w-full flex items-center gap-4 px-5 py-3.5 rounded-2xl bg-transparent text-[var(--text-muted)] text-left transition-all duration-200 border-none cursor-pointer hover:bg-[var(--accent)] hover:text-white hover:scale-[1.01] hover:translate-x-1 active:bg-[var(--accent)] active:text-white active:scale-[1.01] active:translate-x-1"
                                class:!bg-[var(--accent)]={idx === keyboardState.activeIndex}
                                class:!text-white={idx === keyboardState.activeIndex}
                                class:scale-[1.01]={idx === keyboardState.activeIndex}
                                class:translate-x-1={idx === keyboardState.activeIndex}
                                onmouseenter={() => {
                                    keyboardState.activeIndex = idx;
                                }}
                                onclick={() => {
                                    result.action();
                                    uiState.closeSearch();
                                }}
                            >
                                <div class="w-6 h-6 flex items-center justify-center text-[var(--text-dim)] group-hover:text-white group-active:text-white" class:text-white={idx === keyboardState.activeIndex}>
                                    {#if result.icon === "grid"}<LayoutGrid
                                            size="20"
                                        />{/if}
                                    {#if result.icon === "box" || result.icon === "building"}<Package
                                            size="20"
                                        />{/if}
                                    {#if result.icon === "tool"}<Wrench
                                            size="20"
                                        />{/if}
                                    {#if result.icon === "plus"}<Plus
                                            size="20"
                                        />{/if}
                                    {#if result.icon === "download"}<Download
                                            size="20"
                                        />{/if}
                                    {#if result.icon === "project"}<Briefcase
                                            size="20"
                                        />{/if}
                                    {#if result.icon === "file" || result.icon === "folder"}<FileText
                                            size="20"
                                        />{/if}
                                </div>
                                <div class="flex-1 flex flex-col">
                                    <span class="text-[calc(16px*var(--text-scale))] font-bold text-[var(--text-main)] group-hover:text-white group-active:text-white" class:text-white={idx === keyboardState.activeIndex}>{result.name}</span>
                                    <span class="text-[calc(12px*var(--text-scale))] opacity-70 font-medium"
                                        >{result.category}</span
                                    >
                                </div>
                                <ChevronRight class="opacity-0 transition-opacity duration-200 group-hover:opacity-80 group-active:opacity-80 {idx === keyboardState.activeIndex ? 'opacity-80' : ''}" size="16" />
                            </button>
                        {/each}

                        {#if isSearchingBackend && backendResults.length > 0}
                            <div class="flex items-center justify-center gap-2.5 p-5 text-[calc(13px*var(--text-scale))] font-bold text-[var(--text-dim)]">
                                <LoaderCircle size="14" class="animate-spin" />
                                <span>{t("search.loadingMore")}</span>
                            </div>
                        {/if}
                    </div>
                {:else if searchQuery.length > 0 && !isSearchingBackend}
                    <div class="py-20 px-5 text-center text-[var(--text-dim)] text-[calc(16px*var(--text-scale))]">
                        {t("search.noMatches")} "<span class="text-[var(--text-main)] font-bold">{searchQuery}</span>"
                    </div>
                {/if}
            </div>

            <div class="px-8 py-4 border-t border-[var(--glass-border)] flex gap-8 bg-[var(--bg-card)]">
                <div class="text-[calc(12px*var(--text-scale))] text-[var(--text-dim)] flex gap-2.5 items-center font-bold"><span class="text-[var(--text-main)] bg-[var(--bg-card)] border border-[var(--glass-border)] px-2 py-0.5 rounded-md">↑↓</span> {t("search.navigate")}</div>
                <div class="text-[calc(12px*var(--text-scale))] text-[var(--text-dim)] flex gap-2.5 items-center font-bold"><span class="text-[var(--text-main)] bg-[var(--bg-card)] border border-[var(--glass-border)] px-2 py-0.5 rounded-md">↵</span> {t("search.select")}</div>
                <div class="text-[calc(12px*var(--text-scale))] text-[var(--text-dim)] flex gap-2.5 items-center font-bold">
                    <span class="text-[var(--text-main)] bg-[var(--bg-card)] border border-[var(--glass-border)] px-2 py-0.5 rounded-md">{t("search.esc")}</span>
                    {t("search.close")}
                </div>
            </div>
        </div>
    </div>
{/if}
