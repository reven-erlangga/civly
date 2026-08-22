<script lang="ts">
    import "$lib/styles/app.css";
    import { onMount } from "svelte";

    // Stores
    import { uiState } from "$lib/stores/ui.svelte";
    import { themeState } from "../features/core/theme/apply/stores/theme.svelte";
    import { contextMenuState } from "../features/core/context-menu/show/stores/context-menu.stores.svelte";

    // Layout partials
    import Sidebar from "$lib/layouts/partials/Sidebar.svelte";
    import Navbar from "$lib/layouts/partials/Navbar.svelte";
    import GlobalContextMenu from "../features/core/context-menu/show/parts/GlobalContextMenu.svelte";
    import StatusBar from "$lib/layouts/partials/StatusBar.svelte";
    import WorkspaceArea from "$lib/layouts/WorkspaceArea.svelte";

    // Overlays & global features
    import SplashScreen from "../features/core/splash-screen/read/Index.svelte";
    import SearchFeature from "../features/search/query/Index.svelte";
    import DropZone from "$lib/components/organisms/DropZone.svelte";
    import ConfirmDialog from "$lib/components/molecules/ConfirmDialog.svelte";
    import DragOverlay from "$lib/components/molecules/DragOverlay.svelte";
    import PermissionGateModal from "$lib/components/organisms/PermissionGateModal.svelte";
    import ServerConfigModal from "$lib/components/organisms/ServerConfigModal.svelte";
    import SetupWizardFeature from "../features/core/setup-wizard/run/Index.svelte";
    import { setupWizardStore, isSetupWizardDone } from "../features/core/setup-wizard/run/stores/setup-wizard.stores";

    // Hooks
    import { useDeepLink } from "$lib/hooks/useDeepLink.svelte";
    import { useOnlineStatus } from "$lib/hooks/useOnlineStatus.svelte";
    import { updaterStore } from "../features/core/updater/update/stores/updater.stores";

    // Props (SvelteKit children snippet)
    let { children } = $props();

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

    // Composable hooks
    useDeepLink();
    const { isOnline, isSyncing, lastSynced } = useOnlineStatus();

    // Backend connectivity check — determines whether online features are usable.
    onMount(() => {
        import("@shared/utils/connectivity.util").then(({ refreshBackendConnection }) => {
            refreshBackendConnection().catch(() => {});
        });
    });

    // Re-check backend connection whenever online status changes.
    $effect(() => {
        if (isOnline) {
            import("@shared/utils/connectivity.util").then(({ refreshBackendConnection }) => {
                refreshBackendConnection().catch(() => {});
            });
        } else {
            uiState.setBackendConnected(false);
        }
    });

    // Start sync queue listener — processes queued mutations when coming online
    // Also process any queued items immediately if already online (e.g. after app restart)
    onMount(() => {
        import("@shared/utils/sync.util").then(({ startSyncListener, processSyncQueue }) => {
            startSyncListener(() => uiState.serverUrl);
            if (typeof navigator !== "undefined" && navigator.onLine) {
                processSyncQueue(uiState.serverUrl).catch(() => {});
            }
        });

        // Native menu bar events (macOS File/Edit/View/Window/Help)
        import("@tauri-apps/api/event").then(({ listen }) => {
            listen("menu:check-updates", () => updaterStore.openModal()).catch(() => {});
            listen("menu:toggle-sidebar", () => {
                isSidebarCollapsed = !isSidebarCollapsed;
            }).catch(() => {});
        });

        // Start the task reminder scheduler (desktop notification before due).
        import("../features/notifications/shared/utils/reminder-scheduler").then(({ startReminderScheduler }) => {
            startReminderScheduler();
        });
    });
    // Keep --text-scale in sync on :root so portaled UI (Modal, Toast,
    // DatePicker popup, context menu) which lives outside .app-shell still
    // follows the user's font-size preference.
    $effect(() => {
        const scale = uiState.fontSize === "small" ? 0.9 : uiState.fontSize === "large" ? 1.1 : 1;
        document.documentElement.style.setProperty("--text-scale", String(scale));
    });
</script>

<svelte:window
    bind:innerWidth={windowWidth}
    onclick={() => contextMenuState.close()}
    oncontextmenu={() => contextMenuState.close()}
/>

{#if showSplash}
    <SplashScreen onComplete={() => { showSplash = false; if (!isSetupWizardDone()) setupWizardStore.open(); }} />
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
    <DropZone />
    <DragOverlay />
    <GlobalContextMenu />
    <ConfirmDialog />
    <SetupWizardFeature />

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
    <div style="display: none;">
        {@render children()}
    </div>
{/if}

<style>
    /* Font size overrides driven by uiState.fontSize class.
       Zoom (not font-size) is used because virtually every text node in the
       app uses fixed px utilities (text-[13px] etc.) which ignore inherited
       font-size. Zoom scales everything, so the preference has a real effect.
       --text-scale is also mirrored to :root by $effect so portaled UI
       (Modal/Toast/popups outside .app-shell) follows the same scale. */
    :root { --text-scale: 1; }
    .app-shell { --text-scale: 1; font-size: 13.5px; transition: font-size 0.2s ease; background-color: var(--bg-app); color: var(--text-main); }
    .app-shell.font-size-small  { --text-scale: 0.9; font-size: 11.5px; }
    .app-shell.font-size-medium { --text-scale: 1; font-size: 13.5px; }
    .app-shell.font-size-large  { --text-scale: 1.1; font-size: 15.5px; }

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
