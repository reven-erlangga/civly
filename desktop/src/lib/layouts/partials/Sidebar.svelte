<script lang="ts">
    import { tabsState } from "$lib/stores/tabs/tabs.svelte";
    import { uiState } from "$lib/stores/ui/ui.svelte";
    import { fade } from "svelte/transition";
    import { DynamicIcon } from "$lib/components/atoms/dynamic-icon";
    import { ExternalLink, Pencil, Layers } from "@lucide/svelte";
    import ComputerSpecButton from "../../../features/analytics/computer-spec/Index.svelte";
    import { t } from "$lib/utils/i18n";
    import {
        GROUP_TITLE_KEYS,
        pagesInGroup,
        type PageGroup,
        type PageId,
    } from "$lib/navigation/pages.meta";
    import { openPage } from "$lib/navigation/open-page";
    import { prefetchPageComponent } from "$lib/navigation/pages.components";

    type NavItem = { id: PageId; name: string; icon: string; path: string };

    // `utility` pages live in the navbar/search only, not in the sidebar.
    const SIDEBAR_GROUPS: PageGroup[] = ["general", "analytics", "administration"];

    let { collapsed = false } = $props<{ collapsed?: boolean }>();

    let contextMenu = $state<{
        visible: boolean;
        x: number;
        y: number;
        item: NavItem | null;
    }>({
        visible: false,
        x: 0,
        y: 0,
        item: null,
    });

    let sections = $derived(
        SIDEBAR_GROUPS.map((group) => ({
            title: t(GROUP_TITLE_KEYS[group]!),
            items: pagesInGroup(group).map(
                (page): NavItem => ({
                    id: page.id,
                    name: t(page.titleKey),
                    icon: page.icon,
                    path: page.path,
                }),
            ),
        })),
    );

    function showContextMenu(e: MouseEvent, item: NavItem) {
        e.preventDefault();
        contextMenu = { visible: true, x: e.clientX, y: e.clientY, item };
    }

    function closeContextMenu() {
        contextMenu.visible = false;
    }

    function isNavActive(item: NavItem) {
        if (tabsState.activeTabId === item.id) return true;
        const active = tabsState.activeTab;
        if (active && active.parentId === item.id) return true;
        if (item.path !== "/" && active && active.path && item.path && active.path.startsWith(item.path)) return true;
        return false;
    }
</script>

<svelte:window
    onclick={closeContextMenu}
    oncontextmenu={(e) =>
        (e.target as Element).closest(".nav-item") ? null : closeContextMenu()}
/>

<aside
    class="sidebar-wrapper"
    class:collapsed
    class:overlay-top={uiState.blockingOverlayActive}
>
    <div class="sidebar floating-glass">
        <div class="header-area">
            <div class="logo">
                <div class="logo-box">
                    <Layers size="18" color="white" />
                </div>
                {#if !collapsed}
                    <span class="logo-text">{t('sidebar.appTitle')}</span>
                {/if}
            </div>
        </div>

        <div class="nav-container">
            {#each sections as section}
                <div class="section">
                    {#if !collapsed}
                        <h3 class="section-title">{section.title}</h3>
                    {/if}
                    <div class="items">
                        {#each section.items as item}
                            <button
                                class="nav-item"
                                class:active={isNavActive(item)}
                                aria-label={item.name}
                                title={item.name}
                                onclick={() => openPage(item.id)}
                                onmouseenter={() => prefetchPageComponent(item.id)}
                                onfocus={() => prefetchPageComponent(item.id)}
                                oncontextmenu={(e) => showContextMenu(e, item)}
                            >
                                <div class="icon-wrap">
                                    <DynamicIcon name={item.icon} size={collapsed ? 20 : 18} />
                                </div>
                                {#if !collapsed}
                                    <span class="item-name">{item.name}</span>
                                {/if}
                            </button>
                        {/each}
                    </div>
                </div>
            {/each}
        </div>

        <!-- My Computer at the very bottom of sidebar -->
        <div class="sidebar-footer">
            <ComputerSpecButton collapsed={collapsed} />
        </div>
    </div>
</aside>

{#if contextMenu.visible && contextMenu.item}
    {@const item = contextMenu.item}
    <div
        class="context-menu"
        style="top: {contextMenu.y}px; left: {contextMenu.x}px"
        in:fade={{ duration: 100 }}
    >
        <button
            onclick={() => {
                openPage(item.id);
                closeContextMenu();
            }}
        >
            <ExternalLink size="14" />
            {t('sidebar.openNewTab')}
        </button>
        <div class="divider"></div>
        <button
            onclick={() => {
                uiState.openProperties(item);
                closeContextMenu();
            }}
        >
            <Pencil size="14" />
            {t('sidebar.properties')}
        </button>
    </div>
{/if}

<style>
    .sidebar-wrapper {
        width: 280px;
        height: 100vh;
        padding: 16px;
        transition: width 0.35s cubic-bezier(0.16, 1, 0.3, 1);
        position: relative;
        z-index: 10;
        flex-shrink: 0;
    }

    .sidebar-wrapper.collapsed {
        width: 72px;
        padding: 12px 8px;
    }

    .sidebar-wrapper.overlay-top {
        z-index: 999999;
    }

    /* Auto-compact at narrow window widths */
    @media (max-width: 1100px) {
        .sidebar-wrapper:not(.collapsed) {
            width: 240px;
        }
    }

    @media (max-width: 960px) {
        .sidebar-wrapper:not(.collapsed) {
            width: 72px;
            padding: 12px 8px;
        }
        .sidebar-wrapper:not(.collapsed) .logo-text,
        .sidebar-wrapper:not(.collapsed) .item-name,
        .sidebar-wrapper:not(.collapsed) .section-title {
            display: none;
        }
        .sidebar-wrapper:not(.collapsed) .header-area {
            padding: 20px 4px 12px;
            justify-content: center;
        }
        .sidebar-wrapper:not(.collapsed) .nav-item {
            justify-content: center;
            padding: 10px 4px;
        }
        .sidebar-wrapper:not(.collapsed) .nav-container {
            padding: 0 4px;
        }
        .sidebar-wrapper:not(.collapsed) .sidebar-footer {
            padding: 12px 4px 8px;
            border-top: none;
        }
        .sidebar-wrapper:not(.collapsed) .logo {
            justify-content: center;
        }
    }

    .sidebar {
        height: 100%;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        border: 1px solid var(--glass-border);
    }

    .header-area {
        padding: 28px 24px 20px;
    }
    .logo {
        display: flex;
        align-items: center;
        gap: 14px;
    }
    .logo-box {
        width: 36px;
        height: 36px;
        background: var(--accent);
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: var(--shadow-accent-xl);
    }
    .logo-text {
        font-weight: 800;
        font-size: calc(18px*var(--text-scale));
        letter-spacing: -0.02em;
        color: var(--text-main);
    }

    .nav-container {
        flex: 1;
        padding: 0 12px;
        display: flex;
        flex-direction: column;
        gap: 24px;
        overflow-y: auto;
        scrollbar-width: none;
        transition: gap 0.3s;
    }
    .nav-container::-webkit-scrollbar {
        display: none;
    }

    .section {
        display: flex;
        flex-direction: column;
        gap: 4px;
    }
    .section-title {
        padding: 0 16px;
        margin-bottom: 4px;
        font-size: calc(11px*var(--text-scale));
        font-weight: 800;
        color: var(--text-dim);
        text-transform: uppercase;
        letter-spacing: 0.1em;
    }

    .items {
        display: flex;
        flex-direction: column;
        gap: 2px;
    }

    .nav-item {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 10px 16px;
        border-radius: 12px;
        color: var(--text-muted);
        font-size: calc(14px*var(--text-scale));
        font-weight: 600;
        text-align: left;
        transition: background-color 0.15s, color 0.15s, box-shadow 0.15s, padding 0.3s, justify-content 0.3s;
        background: transparent;
        min-width: 0;
    }

    .icon-wrap {
        width: 20px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.2s;
    }

    .nav-item:hover {
        background: var(--bg-card);
        color: var(--text-main);
    }

    .nav-item.active {
        background: var(--accent);
        color: #fff;
        box-shadow: var(--shadow-accent-lg);
    }

    .sidebar-footer {
        padding: 8px 12px 8px;
        border-top: 1px solid var(--glass-border);
        margin-top: auto;
    }

    /* Collapsed state — icon-only layout */
    .sidebar-wrapper.collapsed .nav-item {
        justify-content: center;
        padding: 10px 4px;
    }

    .sidebar-wrapper.collapsed .icon-wrap {
        width: auto;
    }

    .sidebar-wrapper.collapsed .header-area {
        padding: 20px 4px 12px;
        justify-content: center;
    }

    .sidebar-wrapper.collapsed .logo {
        justify-content: center;
    }

    .sidebar-wrapper.collapsed .nav-container {
        padding: 0 4px;
        gap: 6px;
    }

    .sidebar-wrapper.collapsed .sidebar-footer {
        padding: 12px 4px 8px;
        border-top: none;
    }
</style>
