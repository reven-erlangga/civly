<script lang="ts">
    import { contextMenuState } from "../stores/context-menu.stores.svelte";
    import { fade } from "svelte/transition";
    import DynamicIcon from "$lib/components/atoms/DynamicIcon.svelte";
</script>

{#if contextMenuState.visible}
    <div
        class="fixed bg-(--bg-window) backdrop-blur-(--glass-blur-lg) border border-(--glass-border) rounded-[12px] p-1.5 min-w-[200px] z-[99999] shadow-(--glass-shadow)"
        style="top: {contextMenuState.y}px; left: {contextMenuState.x}px"
        in:fade={{ duration: 80 }}
        role="presentation"
        onkeydown={(e) => e.stopPropagation()}
        onclick={(e) => e.stopPropagation()}
    >
        {#each contextMenuState.actions as action}
            {#if action.label === "divider"}
                <div class="h-[1px] bg-(--glass-border) my-1"></div>
            {:else}
                <button
                    class="w-full text-left px-3 py-2 text-[calc(13px*var(--text-scale))] font-semibold text-(--text-main) rounded-[8px] bg-transparent border-none cursor-default flex items-center gap-3 transition-colors hover:bg-(--accent) hover:text-white"
                    class:danger={action.danger}
                    onclick={() => {
                        action.action?.();
                        contextMenuState.close();
                    }}
                >
                    {#if action.icon}
                        {#if typeof action.icon === "string" && action.icon.startsWith("m-")}
                            <DynamicIcon name={action.icon} size={14} />
                        {:else if typeof action.icon === "string"}
                            {@html action.icon}
                        {:else}
                            <svelte:component this={action.icon} size={14} />
                        {/if}
                    {/if}
                    {action.label}
                </button>
            {/if}
        {/each}
    </div>
{/if}
