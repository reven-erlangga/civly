<script lang="ts">
    import ComputerSpecFooter from "./pages/ComputerSpecFooter.svelte";

    let { collapsed = false }: { collapsed?: boolean } = $props();
</script>

<ComputerSpecFooter {collapsed} />
