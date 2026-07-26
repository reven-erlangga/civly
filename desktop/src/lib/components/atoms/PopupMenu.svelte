<script lang="ts">
    export let open: boolean = false;
    export let className: string = "";

    function handleClose() {
        open = false;
    }
</script>

{#if open}
    <div
        class="absolute top-[calc(100%+12px)] left-1/2 -translate-x-1/2 w-56 p-1.5 z-50 flex flex-col gap-0.5 rounded-lg bg-[var(--bg-window)] border border-[var(--glass-border)] shadow-lg {className}"
        tabindex="-1"
        role="menu"
        on:click|stopPropagation
        on:keydown|stopPropagation={(e) => {
            if (e.key === "Escape") handleClose();
        }}
    >
        <slot />
    </div>
{/if}
