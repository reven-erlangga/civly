<script lang="ts">
    import ProjectIndex from "../../features/management/project/Index.svelte";

    let { tab } = $props<{ tab: { path: string } }>();
</script>

<ProjectIndex {tab} />
