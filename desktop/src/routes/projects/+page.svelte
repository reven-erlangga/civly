<script lang="ts">
    import ProjectIndex from "../../features/management/project/read/Index.svelte";

    let { tab } = $props<{ tab: { path: string } }>();
</script>

<ProjectIndex {tab} />
