<script lang="ts">
    import type { Snippet } from "svelte";

    interface Props {
        variant?: "default" | "primary" | "secondary" | "danger" | "success" | "ghost" | "pin";
        size?: "sm" | "md" | "lg";
        type?: "button" | "submit" | "reset";
        disabled?: boolean;
        class?: string;
        title?: string;
        onclick?: (event: MouseEvent) => void;
        children?: Snippet;
    }

    let {
        variant = "default",
        size = "md",
        type = "button",
        disabled = false,
        class: className = "",
        title,
        onclick,
        children,
    }: Props = $props();

    const baseClasses = "flex items-center justify-center gap-1.5 font-semibold transition-all duration-200 rounded-lg cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 border shrink-0";

    const variantClasses = {
        default: "border-[var(--glass-border)] text-[var(--text-muted)] hover:bg-[var(--accent)] hover:border-[var(--accent)] hover:text-white",
        primary: "bg-[var(--accent)] border-[var(--accent)] text-white hover:opacity-90",
        secondary: "border-[var(--glass-border)] text-[var(--text-main)] hover:bg-white/10",
        danger: "border-[var(--glass-border)] text-[var(--text-muted)] hover:bg-red-500/15 hover:border-red-500 hover:text-red-500",
        success: "border-[var(--glass-border)] text-[var(--text-muted)] hover:bg-emerald-500/15 hover:border-emerald-500 hover:text-emerald-500",
        ghost: "border-transparent text-[var(--text-muted)] hover:bg-white/5 hover:text-[var(--text-main)]",
        pin: "!border-none !rounded-[12px] p-3 text-[calc(18px*var(--text-scale))] font-extrabold bg-[var(--bg-card)] text-[var(--text-main)] hover:bg-[var(--accent)]/10"
    };

    const sizeClasses = {
        sm: "h-[30px] min-w-[30px] px-2.5 text-[calc(11px*var(--text-scale))] rounded-md",
        md: "h-[34px] min-w-[34px] px-3 text-[calc(11.5px*var(--text-scale))]",
        lg: "h-[38px] min-w-[38px] px-4 text-[calc(13px*var(--text-scale))]",
    };
</script>

<button
    {type}
    {disabled}
    {title}
    {onclick}
    class="{baseClasses} {variantClasses[variant]} {sizeClasses[size]} {className}"
>
    {#if children}
        {@render children()}
    {/if}
</button>
