<script lang="ts">
    import type { Snippet } from "svelte";
    import type { FocusEventHandler, KeyboardEventHandler } from "svelte/elements";

    let {
        value = $bindable(""),
        placeholder = "",
        type = "text",
        label = "",
        id = undefined,
        readonly = false,
        onfocus = () => {},
        onkeydown = () => {},
        class: className = "",
        prefix = undefined,
        suffix = undefined
    } = $props<{
        value?: string;
        placeholder?: string;
        type?: string;
        label?: string;
        id?: string;
        readonly?: boolean;
        onfocus?: FocusEventHandler<HTMLInputElement>;
        onkeydown?: KeyboardEventHandler<HTMLInputElement>;
        class?: string;
        prefix?: Snippet;
        suffix?: Snippet;
    }>();

    let inputElement: HTMLInputElement;
    const inputId = $derived(id || `input-${Math.random().toString(36).substring(2, 9)}`);

    export function focus() {
        inputElement?.focus();
    }
</script>

<div class={className}>
    {#if label}
        <label for={inputId} class="text-[11px] font-extrabold text-(--text-dim) uppercase tracking-[0.06em] mb-1.5 block cursor-pointer">{label}</label>
    {/if}
    <div class="w-full h-[38px] bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-[var(--radius-pill)] flex items-center px-3.5 gap-3 transition-all duration-200 cursor-text hover:bg-black/5 hover:border-[rgba(138,180,248,0.4)] focus-within:bg-[var(--bg-window)] focus-within:border-[var(--accent)] focus-within:shadow-[0_0_0_4px_var(--accent-dim)]" role="presentation">
    {#if prefix}
        <div class="flex items-center text-[var(--text-dim)] shrink-0">
            {@render prefix()}
        </div>
    {/if}
    
    <input 
        id={inputId}
        bind:this={inputElement}
        bind:value={value}
        {placeholder}
        {type}
        {readonly}
        {onfocus}
        {onkeydown}
        spellcheck="false"
        autocomplete="off"
        class="flex-1 bg-transparent border-none outline-none text-[var(--text-main)] text-[13px] font-semibold p-0 w-full placeholder:text-[var(--text-dim)] placeholder:opacity-60 placeholder:font-medium"
    />

    {#if suffix}
        <div class="flex items-center text-[var(--text-dim)] shrink-0">
            {@render suffix()}
        </div>
    {/if}
</div>
</div>
