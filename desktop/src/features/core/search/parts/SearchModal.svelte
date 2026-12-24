<script lang="ts">
    import { uiState } from "$lib/stores/ui/ui.svelte";
    import { openPage } from "$lib/navigation/open-page";
    import { resolvePage } from "$lib/navigation/pages.meta";
    import { invoke } from "@tauri-apps/api/core";
    import { t } from "$lib/utils/i18n";
    import { fade, scale } from "svelte/transition";
    import { Input, Skeleton } from "$lib/components/atoms";
    import type { CompanySummary } from "@shared/services/dashboard-summary.service";
    import type { ProcurementSummary } from "../../../management/procurement/shared/types/procurement.type";
    import {
        fetchSmartSearch,
        type SearchResult as BackendResult,
    } from "../services/search.service";
    import { navigationState } from "../stores/navigation.stores";
    import { keyboardState } from "../stores/keyboard.stores.svelte";
    import { listCompanies } from "../../../management/company/shared/services/local-company-store.util";
    import { listProcurementsLocal } from "../../../management/procurement/shared/services/local-procurement-store.util";
    import {
        searchLocalContent,
        type ContentHit,
    } from "../shared/utils/local-content-search.util";

    type LocalSearchResults = {
        companies: CompanySummary[];
        procurements: ProcurementSummary[];
    };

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
        Calendar,
    } from "@lucide/svelte";

    let inputValue = $state("");
    let searchQuery = $state("");
    let debounceTimer: any = null;
    let isSearchingBackend = $state(false);
    let backendResults = $state<any[]>([]);
    let inputComponent = $state<any>(null);

    $effect(() => {
        const val = inputValue;
        if (debounceTimer) clearTimeout(debounceTimer);
        // Read synchronously so the effect tracks `inputValue`; reading it only
        // inside the timeout made the effect run once on mount, so later
        // queries never updated the results.
        const nextQuery = inputValue;
        debounceTimer = setTimeout(() => {
            searchQuery = nextQuery;
            keyboardState.resetIndex();
        }, 150);
        return () => {
            if (debounceTimer) clearTimeout(debounceTimer);
        };
    });

    // Local SQLite search: only the matching rows cross the IPC boundary.
    let localCompanies = $state<CompanySummary[]>([]);
    let localProcurements = $state<ProcurementSummary[]>([]);
    let localSearchSeq = 0;

    $effect(() => {
        const query = searchQuery.trim();
        if (query.length < 2) {
            localCompanies = [];
            localProcurements = [];
            return;
        }

        const seq = ++localSearchSeq;
        const timer = setTimeout(() => {
            invoke<LocalSearchResults>("local_search", { query, limit: 5 })
                .then((results) => {
                    if (seq !== localSearchSeq) return;
                    localCompanies = results.companies ?? [];
                    localProcurements = results.procurements ?? [];
                })
                .catch(() => {
                    if (seq !== localSearchSeq) return;
                    // No Tauri bridge (browser build): search the browser store.
                    const needle = query.toLowerCase();
                    localCompanies = listCompanies()
                        .filter((entry) => entry.company.name.toLowerCase().includes(needle))
                        .slice(0, 5)
                        .map((entry) => ({
                            id: entry.company.id,
                            name: entry.company.name,
                            code: entry.company.code ?? null,
                            status: entry.company.status ?? null,
                            logo: entry.company.logo ?? null,
                        }));
                    localProcurements = listProcurementsLocal()
                        .filter((proc) => (proc.name || "").toLowerCase().includes(needle))
                        .slice(0, 5)
                        .map((proc) => ({
                            id: proc.id,
                            name: proc.name,
                            code: proc.code,
                            status: proc.status,
                        }));
                });
        }, 150);

        return () => clearTimeout(timer);
    });

    // Documents and calendar events live in per-procurement preferences, not in
    // a SQL table, so they are searched separately (and offline-first).
    let contentHits = $state<ContentHit[]>([]);
    let contentSeq = 0;

    $effect(() => {
        const query = searchQuery.trim();
        if (query.length < 2) {
            contentHits = [];
            return;
        }
        const seq = ++contentSeq;
        const timer = setTimeout(() => {
            searchLocalContent(query, 5).then((hits) => {
                if (seq !== contentSeq) return;
                contentHits = hits;
            });
        }, 150);
        return () => clearTimeout(timer);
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

            // Local companies (SQL LIKE, max 5)
            for (const company of localCompanies) {
                results.push({
                    id: `company-${company.id}`,
                    name: company.name,
                    category: t("search.navigation"),
                    icon: "box",
                    action: () => {
                        openPage("companies", {
                            tabId: `company-${company.id}`,
                            title: company.name,
                            path: `/companies?id=${company.id}`,
                            parentId: "companies",
                        });
                    },
                });
            }

            // Local procurements (SQL LIKE, max 5)
            for (const proc of localProcurements) {
                results.push({
                    id: `procurement-${proc.id}`,
                    name: proc.name,
                    category: t("search.procurement") || "Pengadaan",
                    icon: "tag",
                    action: () => {
                        openPage("procurement", {
                            tabId: `procurement-${proc.id}`,
                            path: `/procurement?id=${proc.id}`,
                            title: proc.name,
                        });
                    },
                });
            }

            // Documents + events (max 5 each)
            for (const hit of contentHits) {
                if (hit.kind === "document") {
                    results.push({
                        id: `document-${hit.id}`,
                        name: hit.title,
                        category: t("files.title") || t('quickCreate.documents'),
                        icon: "file",
                        action: () => {
                            openPage("files", {
                                tabId: `preview-file-${hit.title}`,
                                path: `/files?preview=${encodeURIComponent(hit.title)}`,
                                title: hit.title,
                            });
                        },
                    });
                } else {
                    results.push({
                        id: `event-${hit.id}`,
                        name: hit.title,
                        category: t("events.title") || "Agenda",
                        icon: "calendar",
                        action: () => {
                            openPage("procurement", {
                                tabId: `procurement-${hit.projectId}`,
                                path: `/procurement?id=${hit.projectId}`,
                                title: hit.title,
                            });
                        },
                    });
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
                        action: () => {
                            const page = resolvePage(r.path);
                            if (!page) return;
                            openPage(page.id, {
                                tabId: r.id,
                                path: r.path,
                                title: r.title,
                            });
                        },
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
                    <div class="flex flex-col gap-3 p-4" aria-busy="true" aria-label={t("search.searchingServer")}>
                        {#each Array(4) as _}
                            <div class="flex items-center gap-3">
                                <Skeleton class="h-8 w-8 shrink-0" radius="8px" />
                                <div class="flex-1 flex flex-col gap-2">
                                    <Skeleton variant="text" class="w-1/2" />
                                    <Skeleton variant="text" class="w-3/4" />
                                </div>
                            </div>
                        {/each}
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
                                    {#if result.icon === "tag"}<Briefcase
                                            size="20"
                                        />{/if}
                                    {#if result.icon === "file" || result.icon === "folder"}<FileText
                                            size="20"
                                        />{/if}
                                    {#if result.icon === "calendar"}<Calendar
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
                            <div class="flex flex-col gap-2.5 px-1 py-3" aria-busy="true" aria-label={t("search.loadingMore")}>
                                {#each Array(2) as _}
                                    <div class="flex items-center gap-3">
                                        <Skeleton class="h-8 w-8 shrink-0" radius="8px" />
                                        <Skeleton variant="text" class="flex-1" />
                                    </div>
                                {/each}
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
