<script lang="ts">
    import { uiState } from "$lib/stores/ui.svelte";
    import Input from "$lib/components/atoms/Input.svelte";
    import { Search } from "@lucide/svelte";
    import { t } from "$lib/utils/i18n";
</script>

<div
    class="search-wrapper"
    onclick={() => uiState.openSearch()}
    role="presentation"
>
    <Input
        readonly
        placeholder={t('navbar.searchPlaceholder')}
        class="header-search"
    >
        {#snippet prefix()}
            <Search size="16" />
        {/snippet}
        {#snippet suffix()}
            <div class="kbd-badge">
                <span class="kbd-icon">⌘</span>
                <span class="kbd-key">K</span>
            </div>
        {/snippet}
    </Input>
</div>

<style>
    .search-wrapper {
        width: 100%;
        max-width: 380px;
        cursor: pointer;
        transition: max-width 0.3s ease;
    }

    .search-wrapper:hover {
        max-width: 400px;
    }

    :global(.header-search),
    :global(.header-search > div) {
        cursor: pointer !important;
        transition: all 0.2s ease !important;
        background: color-mix(in srgb, var(--bg-card) 60%, transparent) !important;
        backdrop-filter: blur(12px) !important;
        -webkit-backdrop-filter: blur(12px) !important;
        border: none !important;
        box-shadow: var(--shadow-elevation-soft) !important;
        border-radius: 14px !important;
    }

    .search-wrapper:hover :global(.header-search) {
        background: color-mix(in srgb, var(--bg-card) 85%, transparent) !important;
        box-shadow: var(--shadow-elevation-focus), 0 0 0 1px color-mix(in srgb, var(--accent) 20%, transparent) !important;
    }

    .search-wrapper:active :global(.header-search) {
        transform: scale(0.985);
    }

    :global(.header-search input) {
        cursor: pointer !important;
        font-size: calc(13px*var(--text-scale)) !important;
    }

    .kbd-badge {
        display: flex;
        align-items: center;
        gap: 2px;
        font-size: calc(10px*var(--text-scale));
        font-weight: 800;
        color: var(--text-dim);
        background: color-mix(in srgb, var(--bg-app) 60%, transparent);
        padding: 2px 6px;
        border-radius: 6px;
        border: 1px solid var(--glass-border);
        transition: all 0.15s ease;
    }

    .search-wrapper:hover .kbd-badge {
        background: color-mix(in srgb, var(--accent) 10%, var(--bg-card));
        border-color: color-mix(in srgb, var(--accent) 30%, var(--glass-border));
        color: var(--accent);
    }

    .kbd-icon {
        font-size: calc(11px*var(--text-scale));
        line-height: 1;
    }

    .kbd-key {
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
        border-radius: 3px;
        padding: 0 3px;
        font-size: calc(9px*var(--text-scale));
        font-weight: 700;
        line-height: 1.4;
    }
</style>
