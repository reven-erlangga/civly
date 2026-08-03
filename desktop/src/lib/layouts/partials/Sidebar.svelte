<script lang="ts">
    import { tabsState } from "$lib/stores/tabs.svelte";
    import { uiState } from "$lib/stores/ui.svelte";
    import { fade } from "svelte/transition";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
    import { ExternalLink, Pencil, Layers } from "@lucide/svelte";
    import ComputerSpecButton from "../../../features/analytics/computer-spec/Index.svelte";
    import { t } from "$lib/utils/i18n";

    type NavItem = { id: string; name: string; icon: string; path: string };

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

    let sections: { title: string; items: NavItem[] }[] = $derived([
        {
            title: t('sidebar.general'),
            items: [
                {
                    id: "dashboard",
                    name: t('sidebar.dashboard'),
                    icon: "m-grid",
                    path: "/",
                },
                {
                    id: "companies",
                    name: t('sidebar.company'),
                    icon: "m-box",
                    path: "/companies",
                },
                {
                    id: "files",
                    name: t('sidebar.documents'),
                    icon: "m-folder",
                    path: "/files",
                },
                {
                    id: "projects",
                    name: t('sidebar.projects'),
                    icon: "m-project",
                    path: "/projects",
                },
                {
                    id: "procurement",
                    name: t('sidebar.procurement'),
                    icon: "m-box",
                    path: "/procurement",
                },
                {
                    id: "maintenance",
                    name: t('sidebar.tickets'),
                    icon: "m-ticket",
                    path: "/maintenance",
                },
            ],
        },
        {
            title: t('sidebar.analytics'),
            items: [
                {
                    id: "reports",
                    name: t('sidebar.systemStats'),
                    icon: "m-chart",
                    path: "/reports",
                },
                {
                    id: "logs",
                    name: t('sidebar.activityLogs'),
                    icon: "m-list",
                    path: "/logs",
                },
            ],
        },
        {
            title: t('sidebar.administration'),
            items: [
                {
                    id: "banner",
                    name: t('sidebar.banner'),
                    icon: "m-bell",
                    path: "/banner",
                },
                {
                    id: "backup",
                    name: t('sidebar.backupRestore'),
                    icon: "m-cloud",
                    path: "/backup",
                },
                {
                    id: "settings",
                    name: t('sidebar.preferences'),
                    icon: "m-gear",
                    path: "/settings",
                },
            ],
        },
    ]);

    function showContextMenu(e: MouseEvent, item: NavItem) {
        e.preventDefault();
        contextMenu = { visible: true, x: e.clientX, y: e.clientY, item };
    }

    function closeContextMenu() {
        contextMenu.visible = false;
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
                                class:active={tabsState.activeTabId === item.id}
                                onclick={() =>
                                    tabsState.openTab(
                                        item.id,
                                        item.name,
                                        item.path,
                                        item.icon,
                                    )}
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
                tabsState.openTab(item.id, item.name, item.path, item.icon);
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
        box-shadow: 0 8px 24px rgba(10, 132, 255, 0.4);
    }
    .logo-text {
        font-weight: 800;
        font-size: 18px;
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
        font-size: 11px;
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
        font-size: 14px;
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
        box-shadow: 0 8px 20px rgba(10, 132, 255, 0.3);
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
    }

    .sidebar-wrapper.collapsed .sidebar-footer {
        padding: 12px 4px 8px;
        border-top: none;
    }
</style>
