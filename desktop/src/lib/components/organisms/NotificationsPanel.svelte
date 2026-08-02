<script lang="ts">
    import { uiState } from "$lib/stores/ui.svelte";
    import { fly } from "svelte/transition";
    import { X } from "@lucide/svelte";
    import { t } from "$lib/utils/i18n";
</script>

<div
    class="right-panel floating-glass"
    class:active={uiState.showNotificationsPanel}
    in:fly={{ x: 300, duration: 200, opacity: 0 }}
    out:fly={{ x: 300, duration: 150, opacity: 0 }}
>
    <div class="panel-header">
        <div class="title-section">
            <span class="panel-title">{t('notifications.title')}</span>
            <span class="panel-subtitle">{t('notifications.subtitle')}</span>
        </div>
        <button class="close-btn" onclick={() => uiState.toggleNotificationsPanel()}>
            <X size={18} />
        </button>
    </div>

    <div class="panel-content">
        <!-- Konten notifikasi akan muncul di sini -->
        <p class="empty-state">{t('notifications.empty')}</p>
    </div>
</div>

<style>
    .right-panel {
        position: fixed;
        top: 0;
        right: 0;
        height: 100vh;
        width: 380px;
        background: var(--bg-body);
        border-left: 1px solid var(--glass-border);
        z-index: 999;
        display: flex;
        flex-direction: column;
        transform: translateX(100%);
        transition: transform 0.2s ease-out;
    }
    .right-panel.active {
        transform: translateX(0);
    }

    .panel-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 16px 20px;
        border-bottom: 1px solid var(--glass-border);
    }

    .title-section {
        display: flex;
        flex-direction: column;
    }

    .panel-title {
        font-size: 1.1em;
        font-weight: 700;
        color: var(--text-main);
    }

    .panel-subtitle {
        font-size: 0.8em;
        color: var(--text-muted);
        margin-top: 2px;
    }

    .close-btn {
        background: none;
        border: none;
        color: var(--text-muted);
        cursor: pointer;
        padding: 8px;
        border-radius: 8px;
        transition: background 0.2s ease;
    }
    .close-btn:hover {
        background: var(--bg-card);
    }

    .panel-content {
        flex-grow: 1;
        padding: 20px;
        overflow-y: auto;
    }

    .empty-state {
        color: var(--text-muted);
        text-align: center;
        margin-top: 40px;
    }
</style>
