<script lang="ts">
    import Expanded from "$lib/components/atoms/Expanded.svelte";
    import { uiState } from "$lib/stores/ui.svelte";
    import { Bell, Activity, RotateCw } from "@lucide/svelte";
    import AssistantIndex from "../../../features/ai/assistant/Index.svelte";
    import { activityState } from "../../../features/core/activity-indicator/stores/activity-indicator.stores.svelte";
    import SyncHistoryModal from "../../../features/core/activity-indicator/components/SyncHistoryModal.svelte";
    import Properties from "$lib/components/molecules/Properties.svelte";
    import { t } from "$lib/utils/i18n";

    let showHistoryModal = $state(false);

    let panelTitle = $derived(
        uiState.showNotificationsPanel ? t('rightPanel.notifications') :
        uiState.showAiAssistant ? t('rightPanel.aiAssistant') :
        uiState.showActivityPanel ? t('rightPanel.activity') :
        t('rightPanel.properties')
    );

    let panelSubtitle = $derived(
        uiState.showNotificationsPanel ? t('rightPanel.notificationsDesc') :
        uiState.showActivityPanel ? `${activityState.pending} ${t('rightPanel.pendingItems')}` :
        ""
    );

    function closeExpandedPanel() {
        if (uiState.showNotificationsPanel) {
            uiState.toggleNotificationsPanel();
        } else if (uiState.showAiAssistant) {
            uiState.closeAiAssistant();
        } else if (uiState.showActivityPanel) {
            uiState.closeActivityPanel();
        } else {
            uiState.closeProperties();
        }
    }

    function statusLabel(status: string) {
        switch (status) {
            case 'synced': return t('common.synced');
            case 'syncing': return t('rightPanel.syncing');
            case 'pending': return t('common.pending');
            case 'error': return t('common.failed');
            default: return t('common.pending');
        }
    }
</script>

<aside class="w-full h-full flex" class:visible={uiState.showProperties || uiState.showAiAssistant || uiState.showNotificationsPanel || uiState.showActivityPanel}>
    <Expanded
        title={panelTitle}
        subtitle={panelSubtitle}
        onClose={closeExpandedPanel}
        closeLabel={t('rightPanel.closePanel')}
    >
        {#snippet children()}
            <div class="flex-1 flex flex-col gap-8 overflow-y-auto no-scrollbar">
                {#if uiState.showNotificationsPanel}
                    <div class="h-full flex flex-col items-center justify-center gap-5 text-(--text-dim) text-center p-10">
                        <Bell size="48" strokeWidth="1" opacity="0.2" />
                        <p class="text-[13px] leading-[1.5]">{t('rightPanel.noNotifications')}</p>
                    </div>
                {:else if uiState.showAiAssistant}
                    <AssistantIndex />
                {:else if uiState.showActivityPanel}
                    <div class="flex items-center justify-between pb-2.5 border-b border-(--glass-border) shrink-0 w-full mb-3 px-1">
                        <span class="text-[12px] font-extrabold text-(--text-dim) uppercase tracking-wider">{t('rightPanel.queue')}</span>
                        <button onclick={() => showHistoryModal = true} class="flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-[11px] font-extrabold border border-(--glass-border) bg-(--bg-card) text-(--accent) hover:bg-(--accent-dim) cursor-pointer transition-colors">
                            <Activity size="13" /> {t('rightPanel.history')}
                        </button>
                    </div>
                    {#if activityState.items.length === 0}
                        <div class="h-full flex flex-col items-center justify-center gap-5 text-(--text-dim) text-center p-10">
                            <RotateCw size="48" strokeWidth="1" opacity="0.2" />
                            <p class="text-[13px] leading-[1.5]">{t('rightPanel.noActivity')}</p>
                        </div>
                    {:else}
                        <div class="flex flex-col gap-1">
                            {#each activityState.items as item}
                                <div class="flex items-start gap-3 p-3 bg-(--bg-card) border border-(--glass-border) rounded-[10px] transition-all hover:bg-(--bg-window)">
                                    <span
                                        class="w-2 h-2 min-w-[8px] rounded-full mt-1"
                                        style="background: {item.status === "synced" ? "#34c759" : item.status === "syncing" ? "var(--accent)" : item.status === "pending" ? "#ff9500" : "#ff3b30"}"
                                    ></span>
                                    <div class="flex flex-col gap-0.5 min-w-0 flex-1">
                                        <span class="text-[12px] font-semibold text-(--text-main) truncate">{item.name}</span>
                                        <span class="text-[10px] text-(--text-dim)">
                                            {statusLabel(item.status)}
                                        </span>
                                        {#if item.error}
                                            <span class="text-[10px] text-[#ff3b30] mt-0.5">{item.error}</span>
                                        {/if}
                                    </div>
                                </div>
                             {/each}
                        </div>
                    {/if}
                {:else}
                    <Properties item={uiState.selectedItem} />
                {/if}
            </div>
        {/snippet}
    </Expanded>
</aside>

<SyncHistoryModal bind:show={showHistoryModal} />
