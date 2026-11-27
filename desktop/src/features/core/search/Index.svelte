<script lang="ts">
    import type { Component } from "svelte";
    import { uiState } from "$lib/stores/ui/ui.svelte";

    let SearchModal = $state<Component<any> | null>(null);

    // Load the modal only when search is opened for the first time. Once
    // loaded it stays mounted so the query and keyboard state survive re-opens.
    $effect(() => {
        if (!uiState.showSearch || SearchModal) return;
        void import("./parts/SearchModal.svelte")
            .then((module) => {
                SearchModal = module.default;
            })
            .catch((error) => {
                console.error("Failed to load search modal:", error);
            });
    });
</script>

{#if SearchModal}
    <SearchModal />
{/if}
