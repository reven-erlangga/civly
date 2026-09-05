<script lang="ts">
    import CompanyPage from "../../features/management/company/read/Index.svelte";

    let { tab }: { tab: { path: string } } = $props();
</script>

<CompanyPage {tab} />
