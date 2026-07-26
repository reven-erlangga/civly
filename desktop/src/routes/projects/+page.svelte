<script lang="ts">
    import ProcurementList from "../../features/procurement/pages/ProcurementList.svelte";
    import ProcurementDetail from "../../features/procurement/pages/ProcurementDetail.svelte";
    import ProcurementFilePreview from "../../features/procurement/pages/ProcurementFilePreview.svelte";

    let { tab } = $props<{ tab: { path: string } }>();

    const query = $derived(
        tab.path.includes("?") ? tab.path.split("?")[1] : "",
    );
    const params = $derived(new URLSearchParams(query));
    const projectId = $derived(params.get("id"));
    const previewFile = $derived(params.get("previewFile"));
</script>

{#if previewFile && projectId}
    <ProcurementFilePreview {tab} />
{:else if projectId}
    <ProcurementDetail {tab} />
{:else}
    <ProcurementList {tab} />
{/if}
