<script lang="ts">
    import { fly } from "svelte/transition";

    type ToastPosition =
        | "bottom-center"
        | "bottom-right"
        | "bottom-left"
        | "top-center"
        | "top-right"
        | "top-left";

    type ToastType = "info" | "success" | "warning" | "error";

    interface Props {
        message?: string;
        type?: ToastType;
        position?: ToastPosition;
        visible?: boolean;
        class?: string;
        onclose?: () => void;
    }

    let {
        message = "",
        type = "info",
        position = "bottom-center",
        visible = true,
        class: className = "",
        onclose,
    }: Props = $props();

    const positionClasses: Record<ToastPosition, string> = {
        "bottom-center": "bottom-6 left-1/2 -translate-x-1/2",
        "bottom-right": "bottom-6 right-6",
        "bottom-left": "bottom-6 left-6",
        "top-center": "top-6 left-1/2 -translate-x-1/2",
        "top-right": "top-6 right-6",
        "top-left": "top-6 left-6",
    };

    const typeClasses: Record<ToastType, string> = {
        info: "bg-[var(--text-main)] text-[var(--bg-main)]",
        success: "bg-emerald-600 text-white shadow-emerald-900/20",
        warning: "bg-amber-500 text-white shadow-amber-900/20",
        error: "bg-rose-600 text-white shadow-rose-900/20",
    };

    function portal(node: HTMLElement) {
        document.body.appendChild(node);
        return {
            destroy() {
                if (node.parentNode === document.body) {
                    document.body.removeChild(node);
                }
            }
        };
    }

    const flyY = $derived(position.startsWith("top") ? -20 : 20);
</script>

{#if visible && message}
    <div
        use:portal
        class="fixed z-[9999999] px-5 py-3 rounded-[12px] text-[13px] font-extrabold shadow-xl transition-all duration-200 pointer-events-auto flex items-center gap-2.5 {positionClasses[position]} {typeClasses[type]} {className}"
        in:fly={{ y: flyY, duration: 200 }}
        out:fly={{ y: flyY, duration: 150 }}
        role="alert"
    >
        <span>{message}</span>
        {#if onclose}
            <button
                onclick={onclose}
                class="ml-1 p-0.5 rounded-md hover:bg-black/15 transition-colors cursor-pointer border-none bg-transparent text-current"
                aria-label="Tutup notifikasi"
            >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
            </button>
        {/if}
    </div>
{/if}
