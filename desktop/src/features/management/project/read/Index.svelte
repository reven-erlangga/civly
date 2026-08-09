<script lang="ts">
    import ProjectList from "./parts/ProjectList.svelte";

    let { tab }: { tab: any } = $props();
</script>

<ProjectList {tab} />
