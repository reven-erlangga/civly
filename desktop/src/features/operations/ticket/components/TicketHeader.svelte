<script lang="ts">
    import type { Snippet } from "svelte";
    import Heading from "$lib/components/atoms/Heading.svelte";

    interface Props {
        title?: string;
        subtitle?: string;
        left?: Snippet;
        right?: Snippet;
    }

    let { title = "", subtitle = "", left, right }: Props = $props();
</script>

<div class="flex justify-between items-center w-full">
    <div class="flex items-center gap-4">
        {#if left}
            {@render left()}
        {/if}
        {#if title}
            <Heading level={2} {title} {subtitle} />
        {/if}
    </div>

    {#if right}
        {@render right()}
    {/if}
</div>
