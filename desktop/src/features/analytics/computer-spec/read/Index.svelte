<script lang="ts">
    import ComputerSpecFooter from "./parts/ComputerSpecFooter.svelte";

    let { collapsed = false }: { collapsed?: boolean } = $props();
</script>

<ComputerSpecFooter {collapsed} />
