<script lang="ts">
    import { slide } from "svelte/transition";
    import type { Snippet } from "svelte";
    import { CheckCircle2, XCircle, AlertTriangle, Info, X } from "@lucide/svelte";
    import type { AlertType } from "./alert.type";

    export type { AlertType };

    interface Props {
        message?: string;
        title?: string;
        type?: AlertType;
        variant?: AlertType;
        visible?: boolean;
        class?: string;
        onclose?: () => void;
        children?: Snippet;
    }

    let {
        message = "",
        title = "",
        type,
        variant = "info",
        visible = true,
        class: className = "",
        onclose,
        children,
    }: Props = $props();

    const resolvedType = $derived(type ?? variant);

    const containerClasses: Record<AlertType, string> = {
        info: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20",
        success: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
        warning: "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20",
        error: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20",
    };

    const iconColors: Record<AlertType, string> = {
        info: "text-blue-500",
        success: "text-emerald-500",
        warning: "text-amber-500",
        error: "text-rose-500",
    };
</script>

{#if visible && (message || title || children)}
    <div
        class="relative flex items-start gap-3 p-4 rounded-xl border text-[calc(14px*var(--text-scale))] transition-all duration-200 {containerClasses[resolvedType]} {className}"
        transition:slide={{ duration: 150 }}
        role="alert"
    >
        <div class="shrink-0 mt-0.5 {iconColors[resolvedType]}">
            {#if resolvedType === "success"}
                <CheckCircle2 size={18} />
            {:else if resolvedType === "error"}
                <XCircle size={18} />
            {:else if resolvedType === "warning"}
                <AlertTriangle size={18} />
            {:else}
                <Info size={18} />
            {/if}
        </div>

        <div class="flex-1 min-w-0">
            {#if title}
                <h5 class="m-0 font-extrabold text-[calc(14px*var(--text-scale))] leading-tight mb-1">{title}</h5>
            {/if}
            {#if message}
                <p class="m-0 leading-relaxed font-medium">{message}</p>
            {/if}
            {#if children}
                {@render children()}
            {/if}
        </div>

        {#if onclose}
            <button
                type="button"
                onclick={onclose}
                class="shrink-0 p-1 rounded-lg opacity-70 hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/10 transition-all cursor-pointer border-none bg-transparent text-current"
                aria-label="Close alert"
            >
                <X size={14} />
            </button>
        {/if}
    </div>
{/if}
