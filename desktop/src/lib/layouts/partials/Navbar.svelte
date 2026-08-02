<script lang="ts">
    import { tabsState } from "$lib/stores/tabs.svelte";
    import { themeState } from "../../../features/core/theme/stores/theme.svelte";
    import ThemeTogglePage from "../../../features/core/theme/pages/ThemeTogglePage.svelte";
    import { uiState } from "$lib/stores/ui.svelte";
    import { fade, fly } from "svelte/transition";
    import Button from "$lib/components/atoms/Button.svelte";
    import {
        Bell,
        MoreHorizontal,
        FileText,
        Shield,
        Trash2,
        Calendar,
        Sparkles,
    } from "@lucide/svelte";
    import QuickCreateIndex from "../../../features/core/quick-create/Index.svelte";
    import SearchInput from "../../../features/search/components/SearchInput.svelte";
    import SearchToggle from "../../../features/search/components/SearchToggle.svelte";
    import ActivityIndicator from "../../../features/core/activity-indicator/components/ActivityIndicator.svelte";
    import UpdateChecker from "../../../features/core/updater/components/UpdateChecker.svelte";
    import { t } from "$lib/utils/i18n";

    let { isSidebarCollapsed } = $props();

    let windowWidth = $state(1280);
    let showMoreMenu = $state(false);

    $effect(() => {
        const onResize = () => { windowWidth = window.innerWidth; };
        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
    });

    function toggleMoreMenu(e: MouseEvent) {
        e.stopPropagation();
        showMoreMenu = !showMoreMenu;
    }

    function getFocusProjectIdFromActiveTab(): string | null {
        const path = tabsState.activeTab.path;
        const basePath = path.split("?")[0];
        if (basePath !== "/projects") return null;
        const queryIndex = path.indexOf("?");
        if (queryIndex === -1) return null;
        const params = new URLSearchParams(path.substring(queryIndex));
        return params.get("id");
    }

    // All possible menu items
    type MenuItem = {
        labelKey: string;
        icon: any;
        action: () => void;
        condition?: () => boolean;
    };

    function buildMenuItems(): MenuItem[] {
        return [
            { labelKey: 'navbar.stickyNotes', icon: FileText, action: () => tabsState.openTab("notes", "Sticky Notes", "/notes", "m-edit") },
            { labelKey: 'navbar.activation', icon: Shield, action: () => uiState.openActivation(), condition: () => uiState.isActivated },
            { labelKey: 'navbar.recycleBin', icon: Trash2, action: () => tabsState.openTab("trash", "Recycle Bin", "/trash", "m-trash") },
            { labelKey: 'navbar.events', icon: Calendar, action: () => tabsState.openTab("events", "Events", "/events", "m-calendar") },
            { labelKey: 'navbar.aiAssistant', icon: Sparkles, action: () => uiState.toggleAiAssistant({ focusProjectId: getFocusProjectIdFromActiveTab() }) },
        ];
    }

    const allItems = buildMenuItems();

    // At lg+ (>=1024px): all items inline → overflow empty
    // At md (768-1023px): only last item inline (AI Assistant) → rest in overflow
    // Below md: nothing inline → all in overflow
    let overflowCount = $derived(
        windowWidth >= 1024 ? 0 :
        windowWidth >= 768 ? allItems.length - 1 :
        allItems.length
    );

    let inlineItems = $derived(allItems.slice(0, allItems.length - overflowCount));
    let overflowItems = $derived(allItems.slice(allItems.length - overflowCount));
</script>

<svelte:window onclick={() => { showMoreMenu = false; }} />

<header class="h-16 flex items-center justify-between pl-4 select-none bg-transparent relative z-30 {uiState.blockingOverlayActive ? 'z-[999999]' : ''}">
    <!-- Left: Breadcrumb -->
    <div class="flex-1 min-w-0">
        <div class="flex items-center gap-3 text-[13px]">
            <span class="text-[var(--text-dim)] font-medium hidden sm:inline">{t('navbar.brand')}</span>
            <span class="text-[var(--glass-border)] hidden sm:inline">/</span>
            <span class="text-[var(--text-main)] font-extrabold truncate">{tabsState.activeTab.title}</span>
        </div>
    </div>

    <!-- Center: Search -->
    <div class="hidden lg:flex justify-center px-4 min-w-0 flex-[2]">
        <SearchInput />
    </div>

    <!-- Right: Action Buttons -->
    <div class="flex-1 flex justify-end items-center gap-1.5">
        <!-- Always visible: Quick Actions -->
        <QuickCreateIndex />

        <!-- Always visible: Search toggle (mobile) -->
        <SearchToggle />

        <!-- Inline buttons — rendered count is dynamic based on windowWidth -->
        {#each inlineItems as item}
            <Button
                variant="ghost"
                onclick={item.action}
                title={t(item.labelKey)}
                class="w-[38px] h-[38px] rounded-xl border-none hover:bg-[var(--bg-card)] hover:text-[var(--accent)] text-[var(--text-dim)] flex {item.condition?.() ? 'text-[#32d74b]' : ''}"
            >
                <item.icon size="18" />
            </Button>
        {/each}

        <!-- Theme toggle animation — always rendered inline, never in overflow -->
        <ThemeTogglePage />

        <!-- ⋮ Overflow menu — only visible when items are actually overflowed -->
        {#if overflowItems.length > 0}
        <div class="relative">
            <Button
                variant="ghost"
                onclick={toggleMoreMenu}
                title={t('navbar.moreActions')}
                class="w-[38px] h-[38px] rounded-xl border-none hover:bg-[var(--bg-card)] hover:text-[var(--accent)] text-[var(--text-dim)] {showMoreMenu ? 'bg-[var(--accent-dim)] text-[var(--accent)]' : ''}"
            >
                <MoreHorizontal size="18" />
            </Button>

            {#if showMoreMenu}
                <div
                    class="absolute top-[calc(100%+12px)] right-0 w-[220px] p-2 z-[1000] flex flex-col gap-0.5 shadow-[0_15px_40px_rgba(0,0,0,0.08)] floating-glass"
                    in:fly={{ y: 8, duration: 250, opacity: 0 }}
                    out:fade={{ duration: 150 }}
                >
                    <div class="text-[10px] font-extrabold text-[var(--text-dim)] uppercase tracking-wider px-3 py-2 pb-1">{t('navbar.moreActions')}</div>

                    {#each overflowItems as item}
                        <Button
                            variant="ghost"
                            class="w-full justify-start gap-3 py-2.5 px-3 rounded-lg border-none text-left text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-main)]"
                            onclick={() => { showMoreMenu = false; item.action(); }}
                        >
                            <item.icon size="16" class="opacity-70 {item.condition?.() ? 'opacity-100 text-[#32d74b]' : ''}" />
                            <span>{t(item.labelKey)}</span>
                        </Button>
                    {/each}
                </div>
            {/if}
        </div>
        {/if}

        <!-- Activity indicator (md+) -->
        <div class="hidden md:flex">
            <ActivityIndicator />
        </div>

        <!-- Auto-update checker -->
        <div class="hidden md:flex">
            <UpdateChecker />
        </div>

        <!-- Notifications — always visible -->
        <Button
            variant="ghost"
            title={t('navbar.notifications')}
            onclick={() => uiState.toggleNotificationsPanel()}
            class="w-[38px] h-[38px] rounded-xl border-none hover:bg-[var(--bg-card)] hover:text-[var(--accent)] text-[var(--text-dim)] {uiState.showNotificationsPanel ? 'bg-[var(--accent-dim)] text-[var(--accent)]' : ''}"
        >
            <Bell size="18" />
        </Button>
    </div>
</header>

<style>
    header {
        min-width: 0;
    }
    header > div:first-child {
        overflow: hidden;
        min-width: 0;
    }

    @media (max-width: 1100px) {
        header > div:first-child span:last-child {
            max-width: 140px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            display: inline-block;
        }
    }

    @media (max-width: 960px) {
        header > div:first-child span:first-child,
        header > div:first-child span:nth-child(2) {
            display: none;
        }
        header > div:first-child span:last-child {
            max-width: 120px;
        }
    }
</style>
