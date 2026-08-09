<script lang="ts">
    import ProcurementList from "./parts/ProcurementList.svelte";
    import ProcurementDetail from "./parts/ProcurementDetail.svelte";
    import ProcurementFilePreview from "./parts/ProcurementFilePreview.svelte";

    let { tab }: { tab: { path: string } } = $props();

    const searchParams = $derived(
        tab.path.includes("?")
            ? new URLSearchParams(tab.path.split("?")[1])
            : new URLSearchParams(),
    );
    const hasId = $derived(searchParams.has("id"));
    const hasPreviewFile = $derived(searchParams.has("previewFile"));
</script>

{#if hasPreviewFile}
    <ProcurementFilePreview {tab} />
{:else if hasId}
    <ProcurementDetail {tab} />
{:else}
    <ProcurementList {tab} />
{/if}
