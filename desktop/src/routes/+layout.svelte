<script lang="ts">
    import "$lib/styles/app.css";
    import { onMount } from "svelte";

    // Stores
    import { uiState } from "$lib/stores/ui.svelte";
    import { themeState } from "../features/theme/stores/theme.svelte";
    import { contextMenuState } from "../features/context-menu/stores/context-menu.store.svelte";

    // Layout partials
    import Sidebar from "$lib/layouts/partials/Sidebar.svelte";
    import Navbar from "$lib/layouts/partials/Navbar.svelte";
    import GlobalContextMenu from "../features/context-menu/components/GlobalContextMenu.svelte";
    import StatusBar from "$lib/layouts/partials/StatusBar.svelte";
    import WorkspaceArea from "$lib/layouts/WorkspaceArea.svelte";

    // Overlays & global features
    import SplashScreen from "../features/splash-screen/Index.svelte";
    import SearchFeature from "../features/search/Index.svelte";
    import DropZone from "$lib/components/organisms/DropZone.svelte";
    import DragOverlay from "$lib/components/molecules/DragOverlay.svelte";
    import PermissionGateModal from "$lib/components/organisms/PermissionGateModal.svelte";
    import ServerConfigModal from "$lib/components/organisms/ServerConfigModal.svelte";

    // Hooks
    import { useDeepLink } from "$lib/hooks/useDeepLink.svelte";
    import { useOnlineStatus } from "$lib/hooks/useOnlineStatus.svelte";

    let { children } = $props();

    // Sidebar + window width state
    let isSidebarCollapsed = $state(false);
    let showSplash = $state(true);
    let windowWidth = $state(typeof window !== "undefined" ? window.innerWidth : 1280);

    // Auto-collapse sidebar on narrow windows
    $effect(() => {
        if (windowWidth < 960) isSidebarCollapsed = true;
    });

    // Lazy-loaded feature
    let ActivationFeature = $state<any>(null);
    onMount(async () => {
        const m = await import("../features/activation/pages/ActivationModalPage.svelte");
        ActivationFeature = m.default;
    });

    // Composable hooks
    useDeepLink();
    const { isOnline, isSyncing, lastSynced } = useOnlineStatus();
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
    class="app-shell font-size-{uiState.fontSize} flex h-screen w-screen overflow-hidden relative"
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

{#if children}
    <div style="display: none;">{@render children()}</div>
{/if}

<style>
    /* Font size overrides driven by uiState.fontSize class */
    .app-shell { transition: font-size 0.2s ease; background-color: var(--bg-app); color: var(--text-main); }
    .app-shell.font-size-small  { font-size: 11.5px !important; }
    .app-shell.font-size-medium { font-size: 13.5px !important; }
    .app-shell.font-size-large  { font-size: 15.5px !important; }
</style>
