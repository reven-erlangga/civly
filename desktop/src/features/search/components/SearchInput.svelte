<script lang="ts">
    import { uiState } from "$lib/stores/ui.svelte";
    import Input from "$lib/components/atoms/Input.svelte";
    import { Search } from "@lucide/svelte";
</script>

<div
    class="search-wrapper"
    onclick={() => uiState.openSearch()}
    role="presentation"
>
    <Input
        readonly
        placeholder="Smart Quick Search"
        class="header-search"
    >
        {#snippet prefix()}
            <Search size="16" />
        {/snippet}
        {#snippet suffix()}
            <div class="kbd-badge">⌘K</div>
        {/snippet}
    </Input>
</div>

<style>
    .search-wrapper {
        width: 100%;
        max-width: 360px;
        cursor: pointer;
    }

    :global(.header-search),
    :global(.header-search input) {
        cursor: pointer !important;
    }

    .kbd-badge {
        font-size: 10px;
        font-weight: 800;
        color: var(--text-dim);
        background: rgba(0, 0, 0, 0.05);
        padding: 2px 6px;
        border-radius: 6px;
        border: 1px solid var(--glass-border);
    }
</style>
