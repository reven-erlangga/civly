<script lang="ts">
    import { fade, slide, fly } from "svelte/transition";
    import { Search, ActivityIcon, Briefcase } from "@lucide/svelte";
    import Heading from "$lib/components/atoms/Heading.svelte";
    import FilterTab from "$lib/components/atoms/FilterTab.svelte";
    import Input from "$lib/components/atoms/Input.svelte";
    import {
        filteredActivities as filteredActivitiesStore,
        loadFilteredActivities,
    } from "@features/analytics/activity-log/stores/filtered-activities.stores";
    import { onMount } from "svelte";
    import { t } from "$lib/utils/i18n";

    let searchQuery = $state("");
    let selectedType = $state("All");

    onMount(() => {
        loadFilteredActivities(searchQuery, selectedType);
    });

    $effect(() => {
        loadFilteredActivities(searchQuery, selectedType);
    });

    function getActivityIndicatorColor(type: string) {
        if (type === "success") return "#30d158";
        if (type === "warning") return "#ff9f0a";
        if (type === "error") return "#ff453a";
        return "#0a84ff";
    }
</script>

<div class="flex flex-col gap-6 max-w-[1000px] w-full animate-[slideUp_0.4s_cubic-bezier(0.16,1,0.3,1)_forwards]">
    <div class="flex justify-between items-end mb-2">
        <Heading
            title={t('activity.title')}
            subtitle={t('activity.subtitle')}
            level={2}
            class="header-left"
        />
    </div>

    <!-- Filters Bar -->
    <div class="flex flex-col md:flex-row justify-between items-center p-3 px-5 gap-4 glass-card">
        <div class="w-full md:flex-1">
            <Input
                placeholder={t('activity.searchPlaceholder')}
                bind:value={searchQuery}
            >
                {#snippet prefix()}
                    <Search size="18" class="text-[var(--text-dim)]" />
                {/snippet}
            </Input>
        </div>
        <div class="flex gap-1.5 overflow-x-auto w-full md:w-auto">
            {#each ["All", "Success", "Info", "Warning", "Error"] as opt}
                <FilterTab
                    label={opt}
                    active={selectedType === opt}
                    onselect={() => (selectedType = opt)}
                />
            {/each}
        </div>
    </div>

    <!-- Timeline Body -->
    <div class="p-8 min-h-[400px] flex flex-col glass-card">
        {#if $filteredActivitiesStore.loading}
            <div class="flex-1 flex flex-col items-center justify-center p-[60px] text-center" in:fade>
                <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-[var(--accent)] mb-6"></div>
                <h3 class="text-lg font-bold mb-2">{t('common.loading')}</h3>
                <p class="text-[var(--text-muted)] text-sm">Mengambil data aktivitas dari server.</p>
            </div>
        {:else if $filteredActivitiesStore.data.length === 0}
            <div class="flex-1 flex flex-col items-center justify-center p-[60px] text-center" in:fade>
                <div class="text-[var(--text-muted)] opacity-20 mb-6">
                    <ActivityIcon size="64" />
                </div>
                <h3 class="text-lg font-bold mb-2">{t('activity.empty')}</h3>
                <p class="text-[var(--text-muted)] text-sm">Aktivitas proyek yang Anda lakukan akan terekam di sini.</p>
            </div>
        {:else}
            <div class="flex flex-col relative">
                {#each $filteredActivitiesStore.data as activity, i (activity.id)}
                    <div
                        class="flex gap-5 relative group"
                        in:fly={{ y: 20, delay: i * 30 }}
                        out:fade
                    >
                        <div class="flex flex-col items-center w-3">
                            <div
                                class="w-3 h-3 rounded-full z-10 shrink-0 shadow-[0_0_8px_rgba(0,0,0,0.2)]"
                                style="background: {getActivityIndicatorColor(
                                    activity.displayType,
                                )}"
                            ></div>
                            {#if i < $filteredActivitiesStore.data.length - 1}
                                <div class="w-[2px] flex-1 bg-[var(--glass-border)] my-1"></div>
                            {/if}
                        </div>
                        <div class="flex-1 pb-7 flex flex-col gap-1.5">
                            <div class="flex flex-col sm:flex-row justify-between items-start gap-4">
                                <div class="flex flex-col gap-1">
                                    <span class="text-[14.5px] font-extrabold text-[var(--text-main)]"
                                        >{activity.displayTitle}</span
                                    >
                                    <span class="inline-flex items-center gap-1 text-[10px] font-black uppercase text-[var(--accent)] bg-[var(--accent-dim)] px-1.5 py-0.5 rounded-md w-fit">
                                        <Briefcase size="10" />
                                        {activity.projectName}
                                    </span>
                                </div>
                                <span class="text-[11px] text-[var(--text-dim)] font-bold">{activity.displayDate}</span>
                            </div>
                            <p class="text-[13px] leading-relaxed text-[var(--text-muted)]">{activity.description}</p>
                            <span class="text-[11.5px] text-[var(--text-dim)]"
                                >Entity: <strong class="font-bold">{activity.entityType}</strong> | Action: <strong class="font-bold">{activity.displayTitle}</strong></span
                             >
                        </div>
                    </div>
                {/each}
            </div>
        {/if}
    </div>
</div>
