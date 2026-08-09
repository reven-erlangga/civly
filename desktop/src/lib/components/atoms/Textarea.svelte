<script lang="ts">
    import type { FocusEventHandler, KeyboardEventHandler, FormEventHandler } from "svelte/elements";

    let {
        value = $bindable(""),
        placeholder = "",
        label = "",
        id = undefined,
        rows = 3,
        readonly = false,
        disabled = false,
        error = "",
        onfocus = () => {},
        onkeydown = () => {},
        oninput = () => {},
        class: className = "",
    } = $props<{
        value?: string;
        placeholder?: string;
        label?: string;
        id?: string;
        rows?: number;
        readonly?: boolean;
        disabled?: boolean;
        error?: string;
        onfocus?: FocusEventHandler<HTMLTextAreaElement>;
        onkeydown?: KeyboardEventHandler<HTMLTextAreaElement>;
        oninput?: FormEventHandler<HTMLTextAreaElement>;
        class?: string;
    }>();

    let textareaElement: HTMLTextAreaElement;
    const textareaId = $derived(id || `textarea-${Math.random().toString(36).substring(2, 9)}`);

    export function focus() {
        textareaElement?.focus();
    }
</script>

<div class={className}>
    {#if label}
        <label for={textareaId} class="text-[calc(12px*var(--text-scale))] font-bold text-(--text-main) mb-1.5 block cursor-pointer">{label}</label>
    {/if}
    <div
        class="w-full bg-[var(--bg-card)] border-[1.5px] border-[var(--glass-border)] rounded-[var(--radius-pill)] flex px-3.5 py-2 transition-all duration-200 cursor-text hover:bg-black/5 hover:border-[rgba(138,180,248,0.4)] focus-within:bg-[var(--bg-window)] focus-within:border-[var(--accent)] focus-within:shadow-[0_0_0_4px_var(--accent-dim)] {disabled ? 'opacity-50 pointer-events-none' : ''} {error ? 'border-(--color-danger)' : ''}"
        role="presentation"
    >
        <textarea
            id={textareaId}
            bind:this={textareaElement}
            bind:value={value}
            {placeholder}
            {rows}
            {readonly}
            {onfocus}
            {onkeydown}
            spellcheck="false"
            class="flex-1 bg-transparent border-none outline-none text-[var(--text-main)] text-[calc(13px*var(--text-scale))] font-semibold p-0 w-full resize-none placeholder:text-[var(--text-dim)] placeholder:opacity-60 placeholder:font-medium"
        ></textarea>
    </div>
</div>
