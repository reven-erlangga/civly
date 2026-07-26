<script lang="ts">
  export let items: any[] = [];
  export let itemHeight: number = 80; // px, adjust as needed
  export let height: string = '600px'; // container height

  let container: HTMLDivElement | null = null;
  let scrollTop = 0;
  let containerHeight = 0;

  import { onMount } from 'svelte';
  onMount(() => {
    if (container) {
      containerHeight = container.clientHeight;
    }
  });

  $: totalHeight = items.length * itemHeight;
  $: visibleCount = Math.ceil(containerHeight / itemHeight) + 2; // extra buffer
  $: startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - 1);
  $: endIndex = Math.min(items.length, startIndex + visibleCount);
  $: offsetTop = startIndex * itemHeight;

  function onScroll(e: Event) {
    const target = e.target as HTMLElement;
    scrollTop = target.scrollTop;
  }
</script>

<div bind:this={container} class="virtual-list" style="height:{height};overflow:auto;" on:scroll={onScroll}>
  <div style="height:{totalHeight}px;position:relative;">
    {#each items.slice(startIndex, endIndex) as item, i (item.id)}
      <div style="position:absolute;top:{(startIndex + i) * itemHeight}px;width:100%;">
        <slot {item} />
      </div>
    {/each}
  </div>
</div>

<style>
  .virtual-list {
    /* optional custom styling */
  }
</style>
