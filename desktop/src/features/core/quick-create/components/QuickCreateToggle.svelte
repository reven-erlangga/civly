<script lang="ts">
    import { Settings, Package, UserPlus, Download } from "@lucide/svelte";
    import { fade, fly } from "svelte/transition";
    import Button from "$lib/components/atoms/Button.svelte";
    import PopupMenu from "$lib/components/atoms/PopupMenu.svelte";
    import { t } from "$lib/utils/i18n";

    let showQuickMenu = $state(false);

    function toggleQuickMenu(e: Event) {
        e.stopPropagation();
        showQuickMenu = !showQuickMenu;
    }

    function closeQuickMenu() {
        showQuickMenu = false;
    }
</script>

<svelte:window onclick={closeQuickMenu} />

<div class="relative inline-block">
    <div
        role="button"
        tabindex="0"
        onclick={toggleQuickMenu}
        onkeydown={(e) => e.key === "Enter" && toggleQuickMenu(e)}
        title="Quick Actions"
        class="flex items-center justify-center cursor-pointer w-[38px] h-[38px] rounded-xl transition-all duration-200 border-none bg-[var(--accent-dim)] text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white"
        class:activeToggle={showQuickMenu}
    >
        <Settings size="18" />
    </div>

    <PopupMenu bind:open={showQuickMenu}>
        <div class="flex flex-col gap-0.5 w-full">
            <button
                onclick={closeQuickMenu}
                class="flex items-center justify-start w-full gap-3 px-3 py-2.5 rounded-md border border-transparent text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-main)] text-left transition-all duration-200 cursor-pointer"
            >
                <div
                    class="flex items-center justify-center w-7 h-7 rounded-lg bg-[rgba(0,122,255,0.1)] text-[#007aff] shrink-0"
                >
                    <Package size="15" />
                </div>
                <span class="flex-1 text-xs font-semibold"
                    >Create Project</span
                >
            </button>
            <button
                onclick={closeQuickMenu}
                class="flex items-center justify-start w-full gap-3 px-3 py-2.5 rounded-md border border-transparent text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-main)] text-left transition-all duration-200 cursor-pointer"
            >
                <div
                    class="flex items-center justify-center w-7 h-7 rounded-lg bg-[rgba(50,215,75,0.1)] text-[#32d74b] shrink-0"
                >
                    <UserPlus size="15" />
                </div>
                <span class="flex-1 text-xs font-semibold">{t('quickCreate.backupNow')}</span>
            </button>
            <div class="h-[1px] bg-[var(--glass-border)] my-1 mx-2.5 opacity-25"></div>
            <button
                onclick={closeQuickMenu}
                class="flex items-center justify-start w-full gap-3 px-3 py-2.5 rounded-md border border-transparent text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-main)] text-left transition-all duration-200 cursor-pointer"
            >
                <div
                    class="flex items-center justify-center w-7 h-7 rounded-lg bg-[rgba(255,159,10,0.1)] text-[#ff9f0a] shrink-0"
                >
                    <Download size="15" />
                </div>
                <span class="flex-1 text-xs font-semibold"
                    >Assign Ticket</span
                >
            </button>
        </div>
    </PopupMenu>
</div>
