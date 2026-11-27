<script lang="ts">
    import { tabsState } from "$lib/stores/tabs/tabs.svelte";
    import { uiState } from "$lib/stores/ui/ui.svelte";
    import { fade } from "svelte/transition";
    import { TabStrip } from "$lib/components/organisms";
    import RightPanel from "$lib/layouts/partials/RightPanel.svelte";
    import QuickActions from "../../features/core/quick-create/parts/QuickActionsPanel.svelte";
    import ContentLayout from "$lib/layouts/ContentLayout.svelte";
    import { resolvePage, getPageComponent } from "$lib/navigation";

    /**
     * Unknown tab paths fall back to the dashboard. The registry owns the
     * fallback component so it stays in sync with the canonical page list.
     */
    function resolveTabComponent(pathWithQuery: string) {
        const page = resolvePage(pathWithQuery);
        if (page) return getPageComponent(page.id);
        if (import.meta.env.DEV) {
            console.warn(
                `[WorkspaceArea] Unknown tab path "${pathWithQuery}" — falling back to dashboard.`
            );
        }
        return getPageComponent("dashboard");
    }

    let isRightPanelExpanded = $derived(
        uiState.showProperties ||
        uiState.showNotificationsPanel ||
        uiState.showQuickActions ||
        uiState.showActivityPanel
    );
</script>

<div class="flex-1 flex gap-4 overflow-hidden min-w-0">
    <!-- Main workspace column -->
    <div class="flex-1 flex flex-col overflow-hidden pt-4 min-w-0 transition-[flex]">
        {#if tabsState.tabs.length > 0}
            <TabStrip />
        {/if}

        <div
            class="floating-glass flex-1 flex overflow-hidden relative"
            class:has-tabs={tabsState.tabs.length > 0}
            class:overlay-top={uiState.blockingOverlayActive}
        >
            <main class="flex-1 relative overflow-hidden">
                {#each tabsState.tabs as tab (tab.id)}
                    {@const isActive = tabsState.activeTabId === tab.id}
                    {#if isActive}
                        {@const CurrentPage = resolveTabComponent(tab.path)}
                        {@const isFullBleed =
                            tab.path.includes("previewFile") ||
                            tab.path.startsWith("/notes")}
                        <div
                            class="tab-instance"
                            class:full-bleed={isFullBleed}
                        >
                            <ContentLayout fullBleed={isFullBleed}>
                                <CurrentPage {tab} />
                            </ContentLayout>
                        </div>
                    {/if}
                {/each}
            </main>
        </div>
    </div>

    <!-- Right panel (collapsible) -->
    <div
        class="right-panel flex flex-col"
        class:expanded={isRightPanelExpanded}
    >
        <div class="w-full h-full" in:fade={{ duration: 200 }}>
            {#if uiState.showQuickActions}
                <QuickActions />
            {:else}
                <RightPanel />
            {/if}
        </div>
    </div>
</div>

<style>
    /* Only flatten top-LEFT corner when tabs are present (connects with leftmost tab).
       Top-right corner always stays rounded. */
    .has-tabs {
        border-top-left-radius: 0 !important;
    }

    .overlay-top {
        z-index: 999999;
    }

    /* Tab instances */
    .tab-instance {
        position: absolute;
        inset: 0;
        overflow-y: auto;
        padding: 40px;
        display: block;
    }

    .tab-instance.full-bleed {
        padding: 0 !important;
        overflow-y: hidden !important;
        display: flex !important;
        flex-direction: column !important;
    }

    @media (max-width: 1200px) {
        .tab-instance { padding: 32px; }
    }
    @media (max-width: 1024px) {
        .tab-instance { padding: 24px; }
    }
    @media (max-width: 768px) {
        .tab-instance { padding: 16px; }
    }
    @media (max-width: 480px) {
        .tab-instance { padding: 12px; }
    }

    /* Right panel slide-in */
    .right-panel {
        width: 0;
        opacity: 0;
        visibility: hidden;
        padding-top: 64px;
        transition: width 0.5s cubic-bezier(0.16, 1, 0.3, 1),
                    opacity 0.5s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .right-panel.expanded {
        width: 360px;
        opacity: 1;
        visibility: visible;
    }

    @media (max-width: 1024px) {
        .right-panel.expanded {
            position: absolute;
            right: 0; top: 0; bottom: 0;
            height: 100%;
            z-index: 50;
            width: 340px;
            max-width: 85vw;
            box-shadow: -15px 0 35px rgba(0, 0, 0, 0.25);
            padding-top: 0;
        }
    }

    @media (max-width: 960px) {
        .right-panel.expanded {
            width: 300px;
            max-width: 80vw;
            box-shadow: -20px 0 40px rgba(0, 0, 0, 0.3);
        }
    }
</style>
