<script lang="ts">
    import { PopupMenuStore } from "./popup-menu.store.svelte";

    let {
        open = $bindable(false),
        className = "",
        children,
    } = $props<{
        open?: boolean;
        className?: string;
        children?: import("svelte").Snippet;
    }>();

    const store = new PopupMenuStore();

    $effect(() => {
        store.open = open;
    });

    $effect(() => {
        open = store.open;
    });
</script>

{#if store.open}
    <div
        class="absolute top-[calc(100%+12px)] left-1/2 -translate-x-1/2 w-56 p-1.5 z-50 flex flex-col gap-0.5 rounded-lg bg-[var(--bg-window)] border border-[var(--glass-border)] shadow-lg {className}"
        tabindex="-1"
        role="menu"
        onclick={(e) => e.stopPropagation()}
        onkeydown={(e) => {
            if (e.key === "Escape") store.close();
        }}
    >
        {@render children?.()}
    </div>
{/if}
