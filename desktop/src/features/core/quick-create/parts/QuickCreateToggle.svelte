<script lang="ts">
    import { Settings, Package, UserPlus } from "@lucide/svelte";
    import { PopupMenu } from "$lib/components/atoms";
    import { t } from "$lib/utils/i18n";
    import { openPage } from "$lib/navigation/open-page";
    import type { PageId } from "$lib/navigation/pages.meta";

    let showQuickMenu = $state(false);

    function toggleQuickMenu(e: Event) {
        e.stopPropagation();
        showQuickMenu = !showQuickMenu;
    }

    function closeQuickMenu() {
        showQuickMenu = false;
    }

    function go(page: PageId) {
        closeQuickMenu();
        openPage(page);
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
                onclick={() => go("procurement")}
                class="flex items-center justify-start w-full gap-3 px-3 py-2.5 rounded-md border border-transparent text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-main)] text-left transition-all duration-200 cursor-pointer"
            >
                <div
                    class="flex items-center justify-center w-7 h-7 rounded-lg bg-(--accent-dim) text-(--accent) shrink-0"
                >
                    <Package size="15" />
                </div>
                <span class="flex-1 text-[calc(12px*var(--text-scale))] font-semibold"
                    >{t('quickCreate.createProcurement')}</span
                >
            </button>
            <button
                onclick={() => go("backup")}
                class="flex items-center justify-start w-full gap-3 px-3 py-2.5 rounded-md border border-transparent text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-main)] text-left transition-all duration-200 cursor-pointer"
            >
                <div
                    class="flex items-center justify-center w-7 h-7 rounded-lg bg-(--color-success)/10 text-(--color-success) shrink-0"
                >
                    <UserPlus size="15" />
                </div>
                <span class="flex-1 text-[calc(12px*var(--text-scale))] font-semibold">{t('quickCreate.backupNow')}</span>
            </button>
        </div>
    </PopupMenu>
</div>
