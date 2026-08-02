<script lang="ts">
    import ProjectList from "./pages/ProjectList.svelte";

    let { tab }: { tab: any } = $props();
</script>

<ProjectList {tab} />
