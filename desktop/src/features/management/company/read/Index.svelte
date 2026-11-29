<script lang="ts">
    import { onMount } from "svelte";
    import { Button, DynamicIcon, Skeleton } from "$lib/components/atoms";
    import { fade } from "svelte/transition";
    import CreateCompany from "../create/Index.svelte";
    import EditCompany from "../edit/Index.svelte";
    import CompanyDetail from "./parts/CompanyDetail.svelte";
    import RemoveCompany from "../remove/Index.svelte";
    import { createCompanyStore } from "./stores/company.stores";
    import { createCompanyListStore } from "./stores/company-list.stores";
    import { openPage } from "$lib/navigation/open-page";
    import { t } from "$lib/utils/i18n";
    import { text, forms, cards } from "$lib/guidelines";

    let { tab }: { tab: { path: string } } = $props();

    const searchParams = $derived(
        tab.path.includes("?")
            ? new URLSearchParams(tab.path.split("?")[1])
            : new URLSearchParams(),
    );
    const companyId = $derived(searchParams.get("id"));
    const hasId = $derived(!!companyId);

    const store = createCompanyStore();
    const listStore = createCompanyListStore();
    const {
        items: companies,
        total,
        loading: isLoading,
        query: searchQuery,
        error: listError,
        hasMore,
    } = listStore;

    onMount(() => {
        if (!hasId) {
            listStore.load(true);
            // Refresh from the backend in the background; the list reloads
            // itself through the `civly:company-changed` event.
            store.syncFromRemote();
        }
    });

    function handleSearchInput(e: Event) {
        const val = (e.target as HTMLInputElement).value;
        listStore.setQuery(val);
    }

    function openCompanyTab(company: { id: string; name: string }) {
        openPage("companies", {
            tabId: `company-${company.id}`,
            title: company.name,
            path: `/companies?id=${company.id}`,
            parentId: "companies",
        });
    }
</script>

{#if hasId}
    <CompanyDetail {tab} />
{:else}
        <!-- Header Section -->
        <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-5 border-b border-[var(--glass-border)] shrink-0">
            <div class="flex items-center gap-3">
                <div class="p-2.5 rounded-2xl bg-[var(--accent-dim)] text-[var(--accent)] shadow-sm">
                    <DynamicIcon name="m-box" size={24} />
                </div>
                <div>
                    <h1 class="{text.pageTitle} m-0">{t('company.title')}</h1>
                    <p class="{text.caption} font-medium m-0 mt-0.5">{t('company.subtitle')}</p>
                </div>
            </div>

            <div class="flex items-center gap-3 w-full sm:w-auto">
                <div class="relative flex-1 sm:w-64">
                    <input
                        type="text"
                        placeholder={t('company.searchPlaceholder')}
                        value={$searchQuery}
                        oninput={handleSearchInput}
                        class={forms.searchInput}
                    />
                    <div class="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-dim)] pointer-events-none">
                        <DynamicIcon name="m-search" size={15} />
                    </div>
                </div>

                <Button
                    variant="primary"
                    size="md"
                    onclick={() => store.openModal()}
                    class="h-10 px-4 rounded-xl font-bold text-[calc(12px*var(--text-scale))] shrink-0 shadow-(--shadow-accent-sm) hover:opacity-90 hover:-translate-y-[1px] transition-all"
                >
                    Tambah Perusahaan
                </Button>
            </div>
        </div>

        <!-- Content Area -->
        <div class="flex-1 w-full mt-5">
            {#if $isLoading}
                <div class="{cards.dataTable}" aria-busy="true" aria-label={t('common.loading')}>
                    <div class="flex flex-col gap-3 p-4">
                        {#each Array(8) as _}
                            <div class="flex items-center gap-4">
                                <Skeleton variant="circle" class="h-10 w-10 shrink-0" />
                                <Skeleton variant="text" class="flex-1" />
                                <Skeleton variant="text" class="w-24" />
                                <Skeleton variant="text" class="w-32" />
                            </div>
                        {/each}
                    </div>
                </div>
            {:else if $companies.length === 0}
                <div class="{cards.emptyState}" in:fade>
                    <div class="p-3.5 rounded-full bg-[var(--accent-dim)] text-[var(--accent)] mb-1">
                        <DynamicIcon name="m-box" size={28} />
                    </div>
                    <h3 class="{text.sectionHeading} m-0">{t('company.noData')}</h3>
                    <p class="{text.caption} max-w-sm m-0">
                        {$searchQuery ? t('company.noSearchResults') : t('company.noData')}
                    </p>
                    {#if !$searchQuery}
                        <Button variant="primary" size="sm" onclick={() => store.openModal()} class="mt-2 rounded-xl">
                            Tambah Perusahaan Pertama
                        </Button>
                    {/if}
                </div>
            {:else}
                <!-- Data Table View -->
                <div class="{cards.dataTable}" in:fade>
                    <div class="overflow-x-auto">
                        <table class="w-full text-left border-collapse">
                            <thead>
                                <tr class="border-b border-[var(--glass-border)] bg-[var(--bg-card)]/80 {text.label} select-none">
                                    <th class="py-3.5 px-4">{t('company.title')}</th>
                                    <th class="py-3.5 px-4">{t('common.code')}</th>
                                    <th class="py-3.5 px-4">{t('company.email')}</th>
                                    <th class="py-3.5 px-4">{t('company.phone')}</th>
                                    <th class="py-3.5 px-4">{t('company.website')}</th>
                                    <th class="py-3.5 px-4">{t('company.address')}</th>
                                    <th class="py-3.5 px-4">{t('company.location')}</th>
                                    <th class="py-3.5 px-4 text-right">{t('common.actions')}</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-[var(--glass-border)] {text.caption}">
                                {#each $companies as company (company.id)}
                                    <tr
                                        class="hover:bg-[var(--accent-dim)]/20 transition-colors group cursor-pointer"
                                        onclick={() => openCompanyTab(company)}
                                    >
                                        <!-- Name -->
                                        <td class="py-3.5 px-4 font-bold text-[var(--text-main)]">
                                            <div class="flex items-center gap-2.5">
                                                {#if company.logo}
                                                    <img
                                                        src={company.logo}
                                                        alt={company.name}
                                                        class="w-8 h-8 rounded-lg object-contain bg-[var(--bg-card)] border border-[var(--glass-border)] p-0.5 shrink-0"
                                                    />
                                                {:else}
                                                    <div class="w-8 h-8 rounded-lg bg-[var(--accent-dim)] text-[var(--accent)] font-black text-[calc(12px*var(--text-scale))] flex items-center justify-center shrink-0 uppercase">
                                                        {(company.code || company.name || "--").slice(0, 2)}
                                                    </div>
                                                {/if}
                                                <span class="font-extrabold group-hover:text-[var(--accent)] transition-colors">{company.name}</span>
                                            </div>
                                        </td>

                                        <!-- Code -->
                                        <td class="py-3.5 px-4 text-[var(--text-dim)] font-mono font-bold">
                                            {#if company.code}
                                                <span class="px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--glass-border)] text-[calc(11px*var(--text-scale))]">
                                                    {company.code}
                                                </span>
                                            {:else}
                                                <span class="text-opacity-40">-</span>
                                            {/if}
                                        </td>

                                        <!-- Email (Censored tag) -->
                                        <td class="py-3.5 px-4">
                                            {#if company.email?.censored}
                                                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 font-medium text-[calc(11px*var(--text-scale))] border border-blue-500/20">
                                                    <DynamicIcon name="m-mail" size={12} />
                                                    {company.email.censored}
                                                </span>
                                            {:else}
                                                <span class="text-[var(--text-dim)] opacity-50">-</span>
                                            {/if}
                                        </td>

                                        <!-- Phone (Censored tag) -->
                                        <td class="py-3.5 px-4">
                                            {#if company.phone?.censored}
                                                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-medium text-[calc(11px*var(--text-scale))] border border-emerald-500/20">
                                                    <DynamicIcon name="m-phone" size={12} />
                                                    {company.phone.censored}
                                                </span>
                                            {:else}
                                                <span class="text-[var(--text-dim)] opacity-50">-</span>
                                            {/if}
                                        </td>

                                        <!-- Website -->
                                        <td class="py-3.5 px-4 text-[var(--text-dim)]" onclick={(e) => e.stopPropagation()}>
                                            {#if company.website}
                                                <a
                                                    href={company.website.startsWith("http") ? company.website : `https://${company.website}`}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    class="text-[var(--accent)] hover:underline font-medium inline-flex items-center gap-1"
                                                >
                                                    {company.website.replace(/^https?:\/\//, '')}
                                                    <DynamicIcon name="m-external-link" size={11} />
                                                </a>
                                            {:else}
                                                <span class="opacity-50">-</span>
                                            {/if}
                                        </td>

                                        <!-- Full Address -->
                                        <td class="py-3.5 px-4 text-[var(--text-dim)] max-w-xs truncate" title={company.fullAddress || ""}>
                                            {company.fullAddress || "-"}
                                        </td>

                                        <!-- Location (City, Province) -->
                                        <td class="py-3.5 px-4 text-[var(--text-dim)]">
                                            {#if company.city || company.province}
                                                <span class="inline-flex items-center gap-1.5">
                                                    <DynamicIcon name="m-pin" size={12} />
                                                    {[company.city, company.province].filter(Boolean).join(", ")}
                                                </span>
                                            {:else}
                                                <span class="opacity-50">-</span>
                                            {/if}
                                        </td>

                                        <!-- Actions -->
                                        <td class="py-3.5 px-4 text-right" onclick={(e) => e.stopPropagation()}>
                                            <div class="flex items-center justify-end gap-2">
                                            <button
                                                type="button"
                                                onclick={() => store.openModal(company)}
                                                class="p-1.5 rounded-lg bg-[var(--bg-card)] hover:bg-[var(--accent-dim)] text-[var(--text-dim)] hover:text-[var(--accent)] border border-[var(--glass-border)] transition-all cursor-pointer"
                                                title={t('company.edit')}
                                            >
                                                <DynamicIcon name="m-edit" size={14} />
                                            </button>
                                            <button
                                                type="button"
                                                onclick={() => store.openConfirmDelete(company)}
                                                class="p-1.5 rounded-lg bg-[var(--bg-card)] hover:bg-(--color-danger)/10 text-[var(--text-dim)] hover:text-(--color-danger) border border-[var(--glass-border)] transition-all cursor-pointer"
                                                title={t('company.delete')}
                                            >
                                                <DynamicIcon name="m-trash" size={14} />
                                            </button>
                                            </div>
                                        </td>
                                    </tr>
                                {/each}
                            </tbody>
                        </table>
                    </div>
                    {#if $listError}
                        <p class="text-center py-2 text-[calc(12px*var(--text-scale))] text-(--color-danger)">
                            {$listError}
                        </p>
                    {/if}
                    {#if $hasMore}
                        <div class="flex justify-center py-3">
                            <Button
                                variant="ghost"
                                size="sm"
                                onclick={() => listStore.loadMore()}
                                disabled={$isLoading}
                            >
                                {t('common.loadMore')} ({$companies.length}/{$total})
                            </Button>
                        </div>
                    {/if}
                </div>
            {/if}
        </div>

        <!-- Company Modal Form & Delete Confirmation -->
{/if}

<!-- Modals rendered outside tab conditional so they're always available -->
<CreateCompany />
<EditCompany />
<RemoveCompany />
