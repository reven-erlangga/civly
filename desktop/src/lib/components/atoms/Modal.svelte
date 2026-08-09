<script lang="ts" module>
    import { writable } from "svelte/store";

    const modalStack = writable<string[]>([]);
    let modalIdCounter = 0;

    export function createModalId() {
        modalIdCounter += 1;
        return `modal-${modalIdCounter}`;
    }

    export function pushModal(id: string) {
        modalStack.update((stack) => [...stack.filter((entry) => entry !== id), id]);
    }

    export function removeModal(id: string) {
        modalStack.update((stack) => stack.filter((entry) => entry !== id));
    }

    export function subscribeModalStack(run: (value: string[]) => void) {
        return modalStack.subscribe(run);
    }
</script>

<script lang="ts">
    import { fade, fly } from "svelte/transition";
    import { cubicIn, cubicOut } from "svelte/easing";
    import { onDestroy } from "svelte";
    import type { Snippet } from "svelte";
    import { t } from "$lib/utils/i18n";
import { X } from "@lucide/svelte";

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

    let {
        open = $bindable(false),
        title = "",
        subtitle = undefined,
        onClose = () => {},
        closeOnBackdrop = true,
        closeOnEscape = true,
        showCloseButton = true,
        maxWidth = "",
        panelPadding = "24px",
        overlayBlur = "10px",
        children,
        header
    } = $props<{
        open?: boolean;
        title?: string;
        subtitle?: string;
        onClose?: () => void;
        closeOnBackdrop?: boolean;
        closeOnEscape?: boolean;
        showCloseButton?: boolean;
        maxWidth?: string;
        panelPadding?: string;
        overlayBlur?: string;
        children?: Snippet;
        header?: Snippet;
    }>();

    const modalId = createModalId();
    let stack: string[] = $state([]);
    let isRegistered = false;

    const unsubscribe = subscribeModalStack((value) => {
        stack = value;
    });

    const isTopModal = $derived(open && stack[stack.length - 1] === modalId);
    const stackLayer = $derived(Math.max(stack.indexOf(modalId), 0));

    function syncModalRegistration(nextOpen: boolean) {
        if (nextOpen) {
            pushModal(modalId);
            isRegistered = true;
            return;
        }

        if (isRegistered) {
            removeModal(modalId);
            isRegistered = false;
        }
    }

    function handleOverlayClick() {
        if (!isTopModal || !closeOnBackdrop) return;
        onClose();
    }

    function handleWindowKeydown(event: KeyboardEvent) {
        if (!open || !isTopModal || !closeOnEscape || event.key !== "Escape") return;
        event.preventDefault();
        onClose();
    }

    $effect(() => {
        syncModalRegistration(open);
    });

    onDestroy(() => {
        unsubscribe();
        removeModal(modalId);
    });
</script>

<svelte:window onkeydown={handleWindowKeydown} />

{#if open}
    <div
        use:portal
        class="fixed inset-0 z-(--modal-z-index) flex items-center justify-center p-6"
        class:pointer-events-none={!isTopModal}
        class:invisible={!isTopModal}
        inert={!isTopModal}
        style="--modal-z-index: {1000000 + stackLayer}; --modal-overlay-blur: {overlayBlur};"
    >
        <button
            class="absolute inset-0 z-10 size-full cursor-default border-none bg-black/36 backdrop-blur-(--modal-overlay-blur)"
            transition:fade={{ duration: 100 }}
            onclick={handleOverlayClick}
            aria-label={t('common.close')}
        ></button>
        <div
            class="floating-glass relative z-20 w-full flex flex-col overflow-hidden will-change-[transform,opacity] origin-center"
            class:translate-z-0={true}
            class:contain-[layout_paint_style]={true}
            class:w-full={!!maxWidth}
            style="padding: {panelPadding}; max-height: calc(100vh - 48px); {maxWidth ? `max-width:${maxWidth};` : ''}"
            role="dialog"
            aria-modal={isTopModal ? "true" : "false"}
            aria-hidden={!isTopModal}
            transition:fly={{ y: 15, duration: 180 }}
            onclick={(event) => event.stopPropagation()}
        >
            {#if header || title || showCloseButton}
                <div class="flex items-start justify-between gap-4 mb-8 shrink-0">
                    <div class="min-w-0 flex-1">
                        {#if header}
                            {@render header()}
                        {:else if title}
                            <h2 class="m-0 text-[calc(20px*var(--text-scale))] font-extrabold tracking-tight leading-tight">{title}</h2>
                            {#if subtitle}
                                <p class="m-0 text-[calc(14px*var(--text-scale))] font-medium leading-normal text-(--text-dim)">{subtitle}</p>
                            {/if}
                        {/if}
                    </div>

                    {#if showCloseButton}
                        <button
                            class="shrink-0 flex items-center justify-center w-[34px] h-[34px] rounded-xl text-(--text-dim) hover:bg-(--bg-card) hover:text-(--text-main) transition-[var(--transition)]"
                            type="button"
                            onclick={onClose}
                            aria-label={t('common.close')}
                        >
                            <X size={18} />
                        </button>
                    {/if}
                </div>
            {/if}

            <!-- .modal-scroll uses horizontal padding so focus glows
                 (box-shadow) of full-width inputs stay inside the scroll
                 container instead of being clipped at its edges. -->
            <div class="flex flex-col min-w-0 min-h-0 flex-1 overflow-y-auto modal-scroll">
                {@render children?.()}
            </div>
        </div>
    </div>
{/if}
