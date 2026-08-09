<script lang="ts">
    import type { Snippet } from "svelte";
    import type { ChangeEventHandler } from "svelte/elements";
    import { ChevronDown } from "@lucide/svelte";

    let {
        value = $bindable(),
        id = "",
        label = "",
        onchange = () => {},
        class: className = "",
        children = undefined,
    } = $props<{
        value?: any;
        id?: string;
        label?: string;
        onchange?: ChangeEventHandler<HTMLSelectElement>;
        class?: string;
        children?: Snippet;
    }>();
</script>

<div class="flex flex-col gap-2 w-full">
    {#if label}
        <label
            for={id}
            class="text-[calc(11px*var(--text-scale))] font-extrabold text-[var(--text-dim)] uppercase tracking-wider"
            >{label}</label
        >
    {/if}

    <div
        class="relative w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-[var(--radius-pill)] flex items-center px-3.5 gap-3 transition-all duration-200 hover:bg-black/5 hover:border-[rgba(138,180,248,0.4)] focus-within:bg-[var(--bg-window)] focus-within:border-[var(--accent)] focus-within:shadow-[0_0_0_4px_var(--accent-dim)] {className}"
    >
        <select
            {id}
            bind:value
            {onchange}
            class="flex-1 bg-transparent border-none outline-none text-[var(--text-main)] text-[calc(13px*var(--text-scale))] font-semibold p-0 w-full appearance-none cursor-pointer pr-6"
        >
            {#if children}
                {@render children()}
            {/if}
        </select>

        <div
            class="absolute right-3.5 pointer-events-none flex items-center text-[var(--text-dim)]"
        >
            <ChevronDown size="14" class="opacity-60" strokeWidth="2.5" />
        </div>
    </div>
</div>
