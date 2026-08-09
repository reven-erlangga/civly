<script lang="ts">
    import Spotlight from "$lib/components/atoms/Spotlight.svelte";
    import type { StackItem } from "../stores/stack-control.stores";
    import type { Banner } from "../../shared/types/banner.type";

    let {
        stackItems = [],
        onOpen = (_index: number) => {},
        onHoverChange = (_value: boolean) => {},
        onWheel = (_event: WheelEvent) => {}
    } = $props<{
        stackItems?: StackItem<Banner>[];
        onOpen?: (index: number) => void;
        onHoverChange?: (value: boolean) => void;
        onWheel?: (event: WheelEvent) => void;
    }>();
</script>

{#if stackItems.length > 0}
    <div
        role="region"
        class="floating-banner-stack"
        aria-live="polite"
        onmouseenter={() => onHoverChange(true)}
        onmouseleave={() => onHoverChange(false)}
        onwheel={onWheel}
    >
        {#each stackItems as stackItem (stackItem.item.id)}
            <Spotlight
                label={stackItem.item.title}
                state={stackItem.stackPosition === 0 ? "active" : stackItem.stackPosition === 1 ? "next" : "last"}
                type="button"
                onclick={() => onOpen(stackItem.index)}
                ariaLabel={`Lihat detail ${stackItem.item.title}`}
                tabindex={stackItem.stackPosition === 0 ? 0 : -1}
            />
        {/each}
    </div>
{/if}

<style>
    .floating-banner-stack {
        width: 100%;
        height: 38px;
        position: relative;
        display: flex;
        align-items: center;
        overflow: visible;
    }
</style>
