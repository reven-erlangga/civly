<script lang="ts">
    import ProcurementList from "./pages/ProcurementList.svelte";
    import ProcurementDetail from "./pages/ProcurementDetail.svelte";

    let { tab }: { tab: { path: string } } = $props();

    const hasId = $derived(
        tab.path.includes("?") &&
            new URLSearchParams(tab.path.split("?")[1]).has("id"),
    );
</script>

{#if hasId}
    <ProcurementDetail {tab} />
{:else}
    <ProcurementList {tab} />
{/if}
