<script lang="ts">
    import "$lib/styles/app.css";
    import { onMount } from "svelte";

    // Stores
    import { uiState } from "$lib/stores/ui.svelte";
    import { themeState } from "../features/core/theme/stores/theme.svelte";
    import { contextMenuState } from "../features/core/context-menu/stores/context-menu.stores.svelte";

    // Layout partials
    import Sidebar from "$lib/layouts/partials/Sidebar.svelte";
    import Navbar from "$lib/layouts/partials/Navbar.svelte";
    import GlobalContextMenu from "../features/core/context-menu/components/GlobalContextMenu.svelte";
    import StatusBar from "$lib/layouts/partials/StatusBar.svelte";
    import WorkspaceArea from "$lib/layouts/WorkspaceArea.svelte";

    // Overlays & global features
    import SplashScreen from "../features/core/splash-screen/Index.svelte";
    import SearchFeature from "../features/search/Index.svelte";
    import DropZone from "$lib/components/organisms/DropZone.svelte";
    import DragOverlay from "$lib/components/molecules/DragOverlay.svelte";
    import PermissionGateModal from "$lib/components/organisms/PermissionGateModal.svelte";
    import ServerConfigModal from "$lib/components/organisms/ServerConfigModal.svelte";

    // Hooks
    import { useDeepLink } from "$lib/hooks/useDeepLink.svelte";
    import { useOnlineStatus } from "$lib/hooks/useOnlineStatus.svelte";

    // Sidebar + window width state
    let isSidebarCollapsed = $state(false);
    let showSplash = $state(true);
    let windowWidth = $state(typeof window !== "undefined" ? window.innerWidth : 1280);

    // Auto-collapse sidebar on narrow windows, auto-expand on wide
    $effect(() => {
        if (windowWidth < 960) {
            isSidebarCollapsed = true;
        } else {
            isSidebarCollapsed = false;
        }
    });

    // Lazy-loaded feature
    let ActivationFeature = $state<any>(null);
    onMount(async () => {
        const m = await import("../features/auth/activation/pages/ActivationModalPage.svelte");
        ActivationFeature = m.default;
    });

    // Composable hooks
    useDeepLink();
    const { isOnline, isSyncing, lastSynced } = useOnlineStatus();

    // Start sync queue listener — processes queued mutations when coming online
    // Also process any queued items immediately if already online (e.g. after app restart)
    onMount(() => {
        import("@shared/utils/sync.util").then(({ startSyncListener, processSyncQueue }) => {
            startSyncListener(() => uiState.serverUrl);
            if (typeof navigator !== "undefined" && navigator.onLine) {
                processSyncQueue(uiState.serverUrl).catch(() => {});
            }
        });
    });
</script>

<svelte:window
    bind:innerWidth={windowWidth}
    onclick={() => contextMenuState.close()}
    oncontextmenu={() => contextMenuState.close()}
/>

{#if showSplash}
    <SplashScreen onComplete={() => (showSplash = false)} />
{/if}

<!-- Root shell -->
<div
    class="app-shell font-size-{uiState.fontSize} flex h-screen w-screen overflow-hidden relative layout-{uiState.layout}"
    data-theme={themeState.theme}
>
    <!-- Global overlays -->
    <PermissionGateModal />
    <ServerConfigModal />
    <SearchFeature />
    {#if ActivationFeature}
        <ActivationFeature />
    {/if}
    <DropZone />
    <DragOverlay />
    <GlobalContextMenu />

    <!-- Sidebar -->
    <Sidebar collapsed={isSidebarCollapsed} />

    <!-- Main area -->
    <div class="flex-1 flex flex-col overflow-hidden min-w-0 pr-4 pb-3 pt-4">
        <Navbar {isSidebarCollapsed} />
        <WorkspaceArea />
        <StatusBar {isOnline} {isSyncing} {lastSynced} />
    </div>
</div>

<style>
    /* Font size overrides driven by uiState.fontSize class */
    .app-shell { transition: font-size 0.2s ease; background-color: var(--bg-app); color: var(--text-main); }
    .app-shell.font-size-small  { font-size: 11.5px !important; }
    .app-shell.font-size-medium { font-size: 13.5px !important; }
    .app-shell.font-size-large  { font-size: 15.5px !important; }

    /* Layout-mode responsive: just hide text labels, let Sidebar control its own width */
    @media (max-width: 1024px) {
        :global(.app-shell.layout-center .sidebar-wrapper .logo-text),
        :global(.app-shell.layout-center .sidebar-wrapper .item-name),
        :global(.app-shell.layout-center .sidebar-wrapper .section-title),
        :global(.app-shell.layout-left .sidebar-wrapper .logo-text),
        :global(.app-shell.layout-left .sidebar-wrapper .item-name),
        :global(.app-shell.layout-left .sidebar-wrapper .section-title),
        :global(.app-shell.layout-right .sidebar-wrapper .logo-text),
        :global(.app-shell.layout-right .sidebar-wrapper .item-name),
        :global(.app-shell.layout-right .sidebar-wrapper .section-title) {
            display: none;
        }
        :global(.app-shell.layout-center .sidebar-wrapper .nav-item),
        :global(.app-shell.layout-left .sidebar-wrapper .nav-item),
        :global(.app-shell.layout-right .sidebar-wrapper .nav-item) {
            justify-content: center;
            padding: 10px 4px;
        }
        :global(.app-shell.layout-center .sidebar-wrapper .header-area),
        :global(.app-shell.layout-left .sidebar-wrapper .header-area),
        :global(.app-shell.layout-right .sidebar-wrapper .header-area) {
            padding: 20px 4px 12px;
            justify-content: center;
        }
        :global(.app-shell.layout-center .sidebar-wrapper .sidebar-footer),
        :global(.app-shell.layout-left .sidebar-wrapper .sidebar-footer),
        :global(.app-shell.layout-right .sidebar-wrapper .sidebar-footer) {
            padding: 12px 4px 8px;
            border-top: none;
        }
        :global(.app-shell.layout-center .sidebar-wrapper .logo),
        :global(.app-shell.layout-left .sidebar-wrapper .logo),
        :global(.app-shell.layout-right .sidebar-wrapper .logo) {
            justify-content: center;
        }
    }
</style>
