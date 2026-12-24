<script lang="ts">
    import "$lib/styles/app.css";
    import { onMount, type Component } from "svelte";

    // Stores
    import { uiState } from "$lib/stores/ui/ui.svelte";
    import { themeState } from "../features/core/theme/stores/theme.svelte";
    import { contextMenuState } from "../features/core/context-menu/stores/context-menu.stores.svelte";

    // Layout partials
    import Sidebar from "$lib/layouts/partials/Sidebar.svelte";
    import Navbar from "$lib/layouts/partials/Navbar.svelte";
    import StatusBar from "$lib/layouts/partials/StatusBar.svelte";
    import WorkspaceArea from "$lib/layouts/WorkspaceArea.svelte";

    // Overlays & global features
    import SplashScreen from "../features/core/splash-screen/Index.svelte";
    import SearchFeature from "../features/core/search/Index.svelte";
    // Direct component imports (not the barrels) so unused molecules stay in
    // their lazy page chunks instead of the preloaded startup bundle.
    import { ConfirmDialog } from "$lib/components/molecules/confirm-dialog";
    import { PermissionGateModal } from "$lib/components/organisms/permission-gate-modal";
    import { Toast } from "$lib/components/atoms/toast";
    import { toastState } from "$lib/stores/toast/toast.svelte";
    import SetupWizardFeature from "../features/core/setup-wizard/Lazy.svelte";
    import {
        setupWizardStore,
        isSetupWizardDone,
    } from "../features/core/setup-wizard/stores/setup-wizard.stores";

    // Hooks
    import { useDeepLink } from "$lib/hooks/useDeepLink.svelte";
    import { useOnlineStatus } from "$lib/hooks/useOnlineStatus.svelte";
    import { updaterStore } from "../features/core/updater/stores/updater.stores";

    // Routes are thin adapters: the tab workspace owns page rendering, so this
    // layout intentionally does not render (or destructure) `children`.

    // Sidebar + window width state
    let isSidebarCollapsed = $state(false);
    let showSplash = $state(true);
    let splashDone = $state(false);
    // Reactive counterpart of `isSetupWizardDone()`, which reads localStorage
    // and therefore cannot drive a `$derived` on its own.
    let wizardFinished = $state(false);
    let onboardingDone = $state(false);
    let windowWidth = $state(typeof window !== "undefined" ? window.innerWidth : 1280);

    // Non-critical overlays are loaded lazily after first paint so the initial
    // preloaded bundle only carries the shell.
    let GlobalContextMenuCmp = $state<Component<any> | null>(null);
    let DropZoneCmp = $state<Component<any> | null>(null);
    let DragOverlayCmp = $state<Component<any> | null>(null);
    let ServerConfigModalCmp = $state<Component<any> | null>(null);
    let UpdateCheckerCmp = $state<Component<any> | null>(null);

    // Boot sequence: splash runs the real init work, then first-run onboarding
    // (language wizard → permission gate) happens on its own screen. The main
    // shell is only mounted once both are done, so the user never sees the
    // dashboard behind an unfinished setup step.
    const needsWizard = $derived(splashDone && !wizardFinished);
    const needsPermissionGate = $derived(
        splashDone && wizardFinished && uiState.showPermissionGate
    );

    /** The app is only interactive once splash + onboarding are behind us. */
    const appReady = $derived(splashDone && onboardingDone);

    // Open the wizard as soon as the splash is out of the way. `visible` is
    // what makes `SetupWizardFeature` mount, so this has to happen here rather
    // than in the splash callback. `isSetupWizardDone()` reads localStorage and
    // is therefore non-reactive — this only fires on the `splashDone` edge.
    $effect(() => {
        if (!splashDone) return;
        if (isSetupWizardDone()) {
            wizardFinished = true;
            return;
        }
        setupWizardStore.open();
    });

    // Once the splash has finished and there is nothing left to ask, onboarding
    // is effectively complete — release the shell. The wizard and the gate
    // announce their own completion via `onFinish` / `onDone`.
    $effect(() => {
        if (!splashDone) return;
        if (!wizardFinished) return;
        if (uiState.showPermissionGate) return;
        onboardingDone = true;
    });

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

    function scheduleIdle(fn: () => void) {
        if (typeof window === "undefined") return;
        const ric = (window as any).requestIdleCallback;
        if (typeof ric === "function") {
            ric(fn, { timeout: 300 });
        } else {
            setTimeout(fn, 0);
        }
    }

    // Backend connectivity check — only meaningful when a server is configured.
    onMount(() => {
        scheduleIdle(() => {
            if (!uiState.serverUrl?.trim()) return;
            import("@shared/utils/connectivity.util").then(({ refreshBackendConnection }) => {
                refreshBackendConnection().catch(() => {});
            });
        });
    });

    // Re-check backend connection whenever online status changes.
    $effect(() => {
        if (isOnline) {
            if (!uiState.serverUrl?.trim()) return;
            import("@shared/utils/connectivity.util").then(({ refreshBackendConnection }) => {
                refreshBackendConnection().catch(() => {});
            });
        } else {
            uiState.setBackendConnected(false);
        }
    });

    // Defer non-critical global overlays + listeners until after first paint.
    onMount(() => {
        scheduleIdle(() => {
            import("../features/core/context-menu/parts/GlobalContextMenu.svelte")
                .then((m) => (GlobalContextMenuCmp = m.default)).catch(() => {});
            import("$lib/components/organisms/drop-zone")
                .then((m) => (DropZoneCmp = m.DropZone)).catch(() => {});
            import("$lib/components/molecules/drag-overlay")
                .then((m) => (DragOverlayCmp = m.DragOverlay)).catch(() => {});
            import("$lib/components/organisms/server-config-modal")
                .then((m) => (ServerConfigModalCmp = m.ServerConfigModal)).catch(() => {});
            import("../features/core/updater/Index.svelte")
                .then((m) => (UpdateCheckerCmp = m.default)).catch(() => {});

            // Native menu bar events (macOS File/Edit/View/Window/Help)
            import("@tauri-apps/api/event").then(({ listen }) => {
                listen("menu:check-updates", () => updaterStore.openModal()).catch(() => {});
                listen("menu:toggle-sidebar", () => {
                    isSidebarCollapsed = !isSidebarCollapsed;
                }).catch(() => {});
            }).catch(() => {});
        });

        scheduleIdle(() => {
            // Sync queue listener + queued mutation drain (only when configured).
            import("@shared/utils/sync.util").then(({ startSyncListener, processSyncQueue }) => {
                startSyncListener(() => uiState.serverUrl);
                if (typeof navigator !== "undefined" && navigator.onLine && uiState.serverUrl?.trim()) {
                    processSyncQueue(uiState.serverUrl).catch(() => {});
                }
            });

            // Start the task reminder scheduler (desktop notification before due).
            import("../features/notifications/shared/utils/reminder-scheduler").then(({ startReminderScheduler }) => {
                startReminderScheduler();
            }).catch(() => {});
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
    onkeydown={(e) => {
        // Command palette shortcut (the "⌘K" hint in the search field).
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
            e.preventDefault();
            if (uiState.showSearch) uiState.closeSearch();
            else uiState.openSearch();
        }
    }}
/>

{#if showSplash}
    <SplashScreen onComplete={() => { showSplash = false; splashDone = true; }} />
{/if}

{#if needsWizard}
    <!-- Only marks the wizard step done. The shell is released by the effect
         below, which waits until the permission gate is resolved too. -->
    <SetupWizardFeature onFinish={() => (wizardFinished = true)} />
{:else if needsPermissionGate}
    <PermissionGateModal onDone={() => (onboardingDone = true)} />
{/if}

{#if appReady}
<!-- Root shell -->
<div
    class="app-shell font-size-{uiState.fontSize} flex h-screen w-screen overflow-hidden relative layout-{uiState.layout}"
    data-theme={themeState.theme}
>
    <!-- Global overlays -->
    {#if ServerConfigModalCmp}<ServerConfigModalCmp />{/if}
    {#if UpdateCheckerCmp}<UpdateCheckerCmp modalOnly />{/if}
    <SearchFeature />
    {#if DropZoneCmp}<DropZoneCmp />{/if}
    {#if DragOverlayCmp}<DragOverlayCmp />{/if}
    {#if GlobalContextMenuCmp}<GlobalContextMenuCmp />{/if}
    <ConfirmDialog />
    <Toast
        message={toastState.message}
        type={toastState.type}
        position="bottom-center"
        visible={toastState.visible}
        onclose={() => toastState.hide()}
    />
    <!-- Re-openable later from Preferences; not part of the boot sequence. -->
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
