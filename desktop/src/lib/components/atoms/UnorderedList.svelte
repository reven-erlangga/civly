<script lang="ts">
    import type { Snippet } from "svelte";

    interface Props {
        items?: string[];
        class?: string;
        children?: Snippet;
    }

    let { items = [], class: className = "", children }: Props = $props();
</script>

<ul
    class="m-0 pl-4.5 flex flex-col gap-2 text-[var(--text-main)] text-sm leading-relaxed list-disc {className}"
>
    {#if children}
        {@render children()}
    {:else}
        {#each items as item}
            <li>{item}</li>
        {/each}
    {/if}
</ul>
