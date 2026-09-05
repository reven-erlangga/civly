<script lang="ts">
    import type { Snippet } from "svelte";

    interface Props {
        variant?: "default" | "success" | "warning" | "danger" | "info";
        class?: string;
        children?: Snippet;
    }

    let {
        variant = "default",
        class: className = "",
        children,
    }: Props = $props();

    const variantClasses = {
        default:
            "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border border-zinc-500/20",
        success:
            "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20",
        warning:
            "bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20",
        danger: "bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20",
        info: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20",
    };
</script>

<span
    class="inline-flex items-center px-3 py-1 rounded text-[calc(10px*var(--text-scale))] font-extrabold uppercase tracking-wide transition-all duration-200 {variantClasses[
        variant
    ]} {className}"
>
    {#if children}
        {@render children()}
    {/if}
</span>
