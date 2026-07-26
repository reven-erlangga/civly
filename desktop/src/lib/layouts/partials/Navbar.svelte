<script lang="ts">
    import { tabsState } from "$lib/stores/tabs.svelte";
    import { themeState } from "../../../features/theme/stores/theme.svelte";
    import ThemeTogglePage from "../../../features/theme/pages/ThemeTogglePage.svelte";
    import { uiState } from "$lib/stores/ui.svelte";
    import { fade, fly } from "svelte/transition";
    import Button from "$lib/components/atoms/Button.svelte";
    import {
        Bell,
        Settings,
        MoreHorizontal,
        FileText,
        Shield,
        Trash2,
        Calendar,
        Sun,
        Moon,
        Sparkles
    } from "@lucide/svelte";
    import AssistantToggle from "../../../features/assistant/components/AssistantToggle.svelte";
    import QuickCreateIndex from "../../../features/quick-create/Index.svelte";
    import SearchInput from "../../../features/search/components/SearchInput.svelte";
    import SearchToggle from "../../../features/search/components/SearchToggle.svelte";
    import ActivityIndicator from "../../../features/activity-indicator/components/ActivityIndicator.svelte";

    let { isSidebarCollapsed } = $props();

    let showMoreMenu = $state(false);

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
</script>

<svelte:window onclick={() => { showMoreMenu = false; }} />

<header class="h-16 flex items-center justify-between pl-4 select-none bg-transparent relative z-30 {uiState.blockingOverlayActive ? 'z-[999999]' : ''}">
    <div class="flex-1">
        <div class="flex items-center gap-3 text-[13px]">
            <span class="text-[var(--text-dim)] font-medium">AssetMaster</span>
            <span class="text-[var(--glass-border)]">/</span>
            <span class="text-[var(--text-main)] font-extrabold">{tabsState.activeTab.title}</span>
        </div>
    </div>

    <div class="hidden lg:flex flex-2 justify-center">
        <SearchInput />
    </div>

    <div class="flex-1 flex justify-end items-center gap-2">
        <!-- QUICK ACTION BUTTON -->
        <QuickCreateIndex />

        <!-- RESPONSIVE SEARCH BUTTON -->
        <SearchToggle />

        <!-- STICKY NOTES BUTTON -->
        <Button
            variant="ghost"
            onclick={() => tabsState.openTab("notes", "Sticky Notes", "/notes", "m-edit")}
            title="Sticky Notes"
            class="w-[38px] h-[38px] rounded-xl border-none hover:bg-[var(--bg-card)] hover:text-[var(--accent)] text-[var(--text-dim)] hidden lg:flex"
        >
            <FileText size="18" />
        </Button>

        <!-- ACTIVATION BUTTON -->
        <Button
            variant="ghost"
            onclick={() => uiState.openActivation()}
            title="Software Activation"
            class="w-[38px] h-[38px] rounded-xl border-none hover:bg-[var(--bg-card)] text-[var(--text-dim)] hidden lg:flex {uiState.isActivated ? 'text-[#32d74b]' : ''}"
        >
            <Shield size="18" />
        </Button>
        
        <!-- RECYCLE BIN BUTTON -->
        <Button
            variant="ghost"
            onclick={() => tabsState.openTab("trash", "Recycle Bin", "/trash", "m-trash")}
            title="Recycle Bin"
            class="w-[38px] h-[38px] rounded-xl border-none hover:bg-[var(--bg-card)] hover:text-[var(--accent)] text-[var(--text-dim)] hidden lg:flex"
        >
            <Trash2 size="18" />
        </Button>

        <!-- CALENDAR BUTTON -->
        <Button
            variant="ghost"
            onclick={() => tabsState.openTab("events", "Events", "/events", "m-calendar")}
            title="Events Calendar"
            class="w-[38px] h-[38px] rounded-xl border-none hover:bg-[var(--bg-card)] hover:text-[var(--accent)] text-[var(--text-dim)] hidden lg:flex"
        >
            <Calendar size="18" />
        </Button>

        <div class="hidden md:block">
            <ThemeTogglePage />
        </div>


        <div class="w-[1px] h-[18px] bg-[var(--glass-border)] mx-1 hidden md:block"></div>

        <div class="hidden md:block">
            <AssistantToggle />
        </div>

        <!-- MORE/OVERFLOW RESPONSIVE MENU -->
        <div class="relative">
            <Button
                variant="ghost"
                onclick={toggleMoreMenu}
                title="More Actions"
                class="w-[38px] h-[38px] rounded-xl border-none hover:bg-[var(--bg-card)] hover:text-[var(--accent)] text-[var(--text-dim)] flex lg:hidden {showMoreMenu ? 'bg-[var(--accent-dim)] text-[var(--accent)]' : ''}"
            >
                <MoreHorizontal size="18" />
            </Button>

            {#if showMoreMenu}
                <div
                    class="absolute top-[calc(100%+12px)] right-0 w-[220px] p-2 z-[1000] flex flex-col gap-0.5 shadow-[0_15px_40px_rgba(0,0,0,0.08)] floating-glass"
                    in:fly={{ y: 8, duration: 250, opacity: 0 }}
                    out:fade={{ duration: 150 }}
                >
                    <div class="text-[10px] font-extrabold text-[var(--text-dim)] uppercase tracking-wider px-3 py-2 pb-1">More Actions</div>
                    
                    <Button
                        variant="ghost"
                        class="w-full justify-start gap-3 py-2 px-3 rounded-lg border-none text-left text-[var(--text-muted)] lg:hidden flex"
                        onclick={() => {
                            showMoreMenu = false;
                            tabsState.openTab("notes", "Sticky Notes", "/notes", "m-edit");
                        }}
                    >
                        <FileText size="16" class="opacity-70" />
                        <span>Sticky Notes</span>
                    </Button>

                    <Button
                        variant="ghost"
                        class="w-full justify-start gap-3 py-2 px-3 rounded-lg border-none text-left text-[var(--text-muted)] lg:hidden flex"
                        onclick={() => {
                            showMoreMenu = false;
                            uiState.openActivation();
                        }}
                    >
                        <Shield size="16" class="opacity-70 {uiState.isActivated ? 'text-[#32d74b] opacity-100' : ''}" />
                        <span>Software Activation</span>
                    </Button>

                    <Button
                        variant="ghost"
                        class="w-full justify-start gap-3 py-2 px-3 rounded-lg border-none text-left text-[var(--text-muted)] lg:hidden flex"
                        onclick={() => {
                            showMoreMenu = false;
                            tabsState.openTab("trash", "Recycle Bin", "/trash", "m-trash");
                        }}
                    >
                        <Trash2 size="16" class="opacity-70" />
                        <span>Recycle Bin</span>
                    </Button>

                    <Button
                        variant="ghost"
                        class="w-full justify-start gap-3 py-2 px-3 rounded-lg border-none text-left text-[var(--text-muted)] lg:hidden flex"
                        onclick={() => {
                            showMoreMenu = false;
                            tabsState.openTab("events", "Events", "/events", "m-calendar");
                        }}
                    >
                        <Calendar size="16" class="opacity-70" />
                        <span>Events Calendar</span>
                    </Button>

                    <Button
                        variant="ghost"
                        class="w-full justify-start gap-3 py-2 px-3 rounded-lg border-none text-left text-[var(--text-muted)] md:hidden flex"
                        onclick={() => {
                            themeState.toggle();
                        }}
                    >
                        {#if themeState.theme === "dark"}
                            <Sun size="16" class="opacity-70" />
                        {:else}
                            <Moon size="16" class="opacity-70" />
                        {/if}
                        <span>Toggle Theme</span>
                    </Button>

                    <Button
                        variant="ghost"
                        class="w-full justify-start gap-3 py-2 px-3 rounded-lg border-none text-left text-[var(--text-muted)] md:hidden flex"
                        onclick={() => {
                            showMoreMenu = false;
                            uiState.toggleAiAssistant({
                                focusProjectId: getFocusProjectIdFromActiveTab()
                            });
                        }}
                    >
                        <Sparkles size="16" class="opacity-70 {uiState.showAiAssistant ? 'text-[var(--accent)] opacity-100' : ''}" />
                        <span>AI Assistant</span>
                    </Button>

                </div>
            {/if}
        </div>

        <div class="hidden md:block">
            <ActivityIndicator />
        </div>

        <Button
            variant="ghost"
            title="Notifications"
            onclick={() => uiState.toggleNotificationsPanel()}
            class="w-[38px] h-[38px] rounded-xl border-none hover:bg-[var(--bg-card)] hover:text-[var(--accent)] text-[var(--text-dim)] {uiState.showNotificationsPanel ? 'bg-[var(--accent-dim)] text-[var(--accent)]' : ''}"
        >
            <Bell size="18" />
        </Button>

    </div>
</header>

<style>
    /* Navbar responsive: truncate breadcrumb at narrow sizes */
    header {
        min-width: 0;
    }

    /* Clamp the breadcrumb title so it doesn't overflow on small windows */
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
