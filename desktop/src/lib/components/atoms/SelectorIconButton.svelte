<script lang="ts">
    import type { Snippet } from "svelte";

    let {
        ariaLabel = "Action",
        disabled = false,
        onClick = () => {},
        children
    } = $props<{
        ariaLabel?: string;
        disabled?: boolean;
        onClick?: () => void;
        children?: Snippet;
    }>();
</script>

<button class="selector-icon-button" type="button" aria-label={ariaLabel} {disabled} onclick={onClick}>
    {@render children?.()}
</button>

<style>
    .selector-icon-button {
        width: 32px;
        height: 32px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        border-radius: 10px;
        color: var(--text-dim);
        transition: all 0.2s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .selector-icon-button:hover:not(:disabled) {
        color: var(--text-main);
        background: rgba(0, 0, 0, 0.04);
    }

    .selector-icon-button:disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }
</style>
