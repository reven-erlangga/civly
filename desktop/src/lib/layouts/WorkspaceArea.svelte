<script lang="ts">
    import type { Component } from "svelte";
    import { tabsState } from "$lib/stores/tabs/tabs.svelte";
    import { uiState } from "$lib/stores/ui/ui.svelte";
    import { fade } from "svelte/transition";
    import { TabStrip } from "$lib/components/organisms/tab-strip";
    import RightPanel from "$lib/layouts/partials/RightPanel.svelte";
    import QuickActions from "../../features/core/quick-create/parts/QuickActionsPanel.svelte";
    import ContentLayout from "$lib/layouts/ContentLayout.svelte";
    import { t } from "$lib/utils/i18n";
    import {
        resolvePage,
        getCachedPageComponent,
        loadPageComponent,
    } from "$lib/navigation";
    import { applyScrollTop, getRememberedScrollTop, rememberScrollTop } from "@shared/utils/scroll-memory.util";

    let activeComponent = $state<Component<any> | null>(null);
    let loadError = $state("");
    let retryTick = $state(0);
    let requestId = 0;

    const activePath = $derived(tabsState.activeTab?.path ?? "/");
    const activePageId = $derived(resolvePage(activePath)?.id ?? "dashboard");
    const isFullBleed = $derived(
        activePath.includes("previewFile") ||
            activePath.startsWith("/notes") ||
            // Document preview lives in its own tab (/files?preview=<id>).
            (activePath.startsWith("/files") && activePath.includes("preview="))
    );

    // Lazy-load only the active page. Cached pages render synchronously; an
    // older request is ignored when the user switches tabs before it resolves.
    $effect(() => {
        const pageId = activePageId;
        void retryTick;
        const request = ++requestId;
        loadError = "";

        const cached = getCachedPageComponent(pageId);
        if (cached) {
            activeComponent = cached;
            return;
        }

        activeComponent = null;
        loadPageComponent(pageId)
            .then((component) => {
                if (request !== requestId) return;
                activeComponent = component;
            })
            .catch((error) => {
                if (request !== requestId) return;
                loadError =
                    error instanceof Error ? error.message : String(error);
            });
    });

    function retryLoad() {
        retryTick += 1;
    }

    let isRightPanelExpanded = $derived(
        uiState.showProperties ||
        uiState.showNotificationsPanel ||
        uiState.showQuickActions ||
        uiState.showActivityPanel
    );

    // Whether the tab strip reaches the panel's right edge. When it does, that
    // corner is squared so the last tab merges into the content. The left corner
    // is always squared while tabs exist: the strip always starts with a tab,
    // even when it is scrolled.
    let tabsFlushRight = $state(false);

    // Per-tab scroll memory for the workspace container. Pages whose height is
    // auto (most of them) scroll here, not in their own content wrapper.
    let tabScrollEl = $state<HTMLDivElement | null>(null);

    function tabScrollKey(id: string): string {
        return `tab-scroll:${id}`;
    }

    function handleTabScroll(event: Event) {
        const id = tabsState.activeTab?.id;
        // Ignore programmatic scrolls from our own restore.
        if (!id || !tabScrollEl || !event.isTrusted) return;
        rememberScrollTop(tabScrollKey(id), tabScrollEl.scrollTop);
    }

    $effect(() => {
        const id = tabsState.activeTab?.id;
        const el = tabScrollEl;
        // Re-run when the page component finishes loading.
        void activeComponent;
        if (!id || !el) return;
        applyScrollTop(el, getRememberedScrollTop(tabScrollKey(id)));
    });
</script>

<div
    class="workspace flex-1 flex gap-4 overflow-hidden min-w-0"
    class:has-tabstrip={tabsState.tabs.length > 0}
>
    <!-- Main workspace column -->
    <div class="flex-1 flex flex-col overflow-hidden pt-4 min-w-0 transition-[flex]">
        {#if tabsState.tabs.length > 0}
            <TabStrip
                onEdgesChange={({ right }) => {
                    tabsFlushRight = right;
                }}
            />
        {/if}

        <div
            class="floating-glass flex-1 flex overflow-hidden relative"
            class:tabs-left={tabsState.tabs.length > 0}
            class:tabs-right={tabsState.tabs.length > 0 && tabsFlushRight}
            class:overlay-top={uiState.blockingOverlayActive}
        >
            <main class="flex-1 relative overflow-hidden">
                {#if tabsState.activeTab}
                    {@const activeTab = tabsState.activeTab}
                    {#if activeComponent}
                        {@const CurrentPage = activeComponent}
                        <div
                            class="tab-instance"
                            class:full-bleed={isFullBleed}
                            bind:this={tabScrollEl}
                            onscroll={handleTabScroll}
                        >
                            <ContentLayout fullBleed={isFullBleed}>
                                <CurrentPage tab={activeTab} />
                            </ContentLayout>
                        </div>
                    {:else if loadError}
                        <div class="page-load-error">
                            <p class="error-title">{t('common.pageLoadFailed')}</p>
                            <p class="error-detail">{loadError}</p>
                            <button class="retry-btn" onclick={retryLoad}>
                                {t('common.retry')}
                            </button>
                        </div>
                    {:else}
                        <div class="page-skeleton" aria-busy="true">
                            <div class="skeleton-block short"></div>
                            <div class="skeleton-block"></div>
                            <div class="skeleton-block tall"></div>
                        </div>
                    {/if}
                {/if}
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
    /* The content panel merges with the tab strip: its top corners are squared
       only while the strip is flush with that edge, so the active tab flows into
       the page instead of appearing to float above a rounded card. */
    .tabs-left {
        border-top-left-radius: 0 !important;
    }

    .tabs-right {
        border-top-right-radius: 0 !important;
    }

    /* Right panel (notifications, properties, …) starts on the same line as the
       content panel: top padding + the tab strip height. */
    .workspace {
        --tabstrip-height: 0px;
    }

    .workspace.has-tabstrip {
        --tabstrip-height: 40px;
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

    /* Lazy page loading states */
    .page-skeleton {
        position: absolute;
        inset: 0;
        padding: 40px;
        display: flex;
        flex-direction: column;
        gap: 16px;
        overflow: hidden;
    }

    .skeleton-block {
        height: 18px;
        border-radius: 8px;
        background: linear-gradient(
            90deg,
            var(--bg-card) 25%,
            var(--glass-border) 50%,
            var(--bg-card) 75%
        );
        background-size: 200% 100%;
        animation: skeleton-shimmer 1.2s ease-in-out infinite;
    }

    .skeleton-block.short {
        width: 30%;
        height: 26px;
    }

    .skeleton-block.tall {
        height: 45%;
    }

    @keyframes skeleton-shimmer {
        0% { background-position: 200% 0; }
        100% { background-position: -200% 0; }
    }

    .page-load-error {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 10px;
        padding: 40px;
        text-align: center;
    }

    .error-title {
        margin: 0;
        font-size: calc(15px * var(--text-scale));
        font-weight: 800;
        color: var(--text-main);
    }

    .error-detail {
        margin: 0;
        max-width: 420px;
        font-size: calc(12px * var(--text-scale));
        color: var(--text-dim);
        overflow-wrap: anywhere;
    }

    .retry-btn {
        padding: 8px 14px;
        border-radius: 10px;
        border: 1px solid var(--accent);
        background: var(--accent);
        color: #fff;
        font-size: calc(12px * var(--text-scale));
        font-weight: 800;
        cursor: pointer;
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
        padding-top: calc(1rem + var(--tabstrip-height, 0px));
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
