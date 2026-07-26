<script lang="ts">
    import { uiState } from "$lib/stores/ui.svelte";
    import { fly } from "svelte/transition";
</script>

<div
    class="right-panel floating-glass"
    class:active={uiState.showNotificationsPanel}
    in:fly={{ x: 300, duration: 200, opacity: 0 }}
    out:fly={{ x: 300, duration: 150, opacity: 0 }}
>
    <div class="panel-header">
        <div class="title-section">
            <span class="panel-title">Notifikasi</span>
            <span class="panel-subtitle">Pesan dan Peringatan Sistem</span>
        </div>
        <button class="close-btn" onclick={() => uiState.toggleNotificationsPanel()}>
            <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                fill="none"
                stroke="currentColor"
                stroke-width="2.5"
                ><line x1="18" y1="6" x2="6" y2="18"></line><line
                    x1="6"
                    y1="6"
                    x2="18"
                    y2="18"
                ></line></svg
            >
        </button>
    </div>

    <div class="panel-content">
        <!-- Konten notifikasi akan muncul di sini -->
        <p class="empty-state">Tidak ada notifikasi baru.</p>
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
