<script lang="ts">
    import { slide } from "svelte/transition";
    import type { Snippet } from "svelte";

    export type AlertType = "info" | "success" | "warning" | "error";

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
        class="relative flex items-start gap-3 p-4 rounded-xl border text-sm transition-all duration-200 {containerClasses[resolvedType]} {className}"
        transition:slide={{ duration: 150 }}
        role="alert"
    >
        <div class="shrink-0 mt-0.5 {iconColors[resolvedType]}">
            {#if resolvedType === "success"}
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                </svg>
            {:else if resolvedType === "error"}
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="15" y1="9" x2="9" y2="15" />
                    <line x1="9" y1="9" x2="15" y2="15" />
                </svg>
            {:else if resolvedType === "warning"}
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
            {:else}
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="16" x2="12" y2="12" />
                    <line x1="12" y1="8" x2="12.01" y2="8" />
                </svg>
            {/if}
        </div>

        <div class="flex-1 min-w-0">
            {#if title}
                <h5 class="m-0 font-extrabold text-sm leading-tight mb-1">{title}</h5>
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
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
            </button>
        {/if}
    </div>
{/if}
