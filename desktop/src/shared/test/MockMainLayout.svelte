<script lang="ts">
  // Test double for $lib/layouts/MainLayout.svelte — just renders its children.
  let { children }: any = $props();
</script>

{@render children?.()}
