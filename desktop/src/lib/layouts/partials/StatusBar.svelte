<script lang="ts">
    import { onMount } from "svelte";
    import { uiState } from "$lib/stores/ui/ui.svelte";
    import { t } from "$lib/utils/i18n";

    let { isOnline, isSyncing, lastSynced } = $props<{
        isOnline: boolean;
        isSyncing: boolean;
        lastSynced: string;
    }>();

    let BannerFeature = $state<any>(null);
    let UpdaterBadge = $state<any>(null);
    let appVersion = $state("…");
    onMount(async () => {
        const [{ default: Banner }, { loadAppVersion, formatAppVersion }, { default: Updater }] = await Promise.all([
            import("../../../features/content/banner/read/parts/BannerFooter.svelte"),
            import("$lib/utils/app-version"),
            import("../../../features/core/updater/Index.svelte"),
        ]);
        BannerFeature = Banner;
        UpdaterBadge = Updater;
        appVersion = formatAppVersion(await loadAppVersion());
    });
</script>

<footer
    class="h-12 flex items-center justify-between px-3 relative z-10 gap-3 text-[calc(10px*var(--text-scale))] text-[var(--text-dim)]"
    class:z-[999999]={uiState.blockingOverlayActive}
>
    <!-- Left: online status + sync time -->
    <div class="flex flex-col items-start justify-center gap-0.5 h-full min-w-fit leading-[1.1]">
        <div class="flex items-center gap-1.5">
            <span
                class="w-1.5 h-1.5 rounded-full"
                class:bg-(--color-success)={isOnline && !isSyncing}
                class:shadow-[0_0_8px_color-mix(in_srgb,var(--color-success)_60%,transparent)]={isOnline && !isSyncing}
                class:bg-(--color-danger)={!isOnline}
                class:shadow-[0_0_8px_color-mix(in_srgb,var(--color-danger)_60%,transparent)]={!isOnline}
                class:bg-(--color-warning)={isSyncing}
                class:shadow-[0_0_8px_color-mix(in_srgb,var(--color-warning)_60%,transparent)]={isSyncing}
                class:animate-pulse={isSyncing}
            ></span>
            <span>{isOnline ? (isSyncing ? t('statusBar.syncing') : t('statusBar.online')) : t('statusBar.offline')}</span>
        </div>
        <span class="text-[var(--text-dim)]">{t('statusBar.lastSynced')}: {lastSynced}</span>
    </div>

    <!-- Center: banner -->
    <div class="flex items-center justify-center flex-1 min-w-0 h-full gap-3">
        {#if BannerFeature}
            <BannerFeature />
        {/if}
    </div>

    <!-- Right: update badge (jika ada) + version -->
    <div class="flex items-center justify-end min-w-fit gap-2">
        {#if UpdaterBadge}
            <UpdaterBadge badgeOnly />
        {/if}
        <span>{appVersion}</span>
    </div>
</footer>
