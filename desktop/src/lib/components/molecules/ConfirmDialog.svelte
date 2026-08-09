<script lang="ts">
    import Modal from "$lib/components/atoms/Modal.svelte";
    import Button from "$lib/components/atoms/Button.svelte";
    import { confirmState } from "$lib/stores/confirm.stores.svelte";
    import { t } from "$lib/utils/i18n";
</script>

<Modal
    open={confirmState.visible}
    title={confirmState.title}
    onClose={() => confirmState.cancel()}
    maxWidth="420px"
    panelPadding="24px"
    showCloseButton={false}
>
    {#snippet children()}
        <div class="flex flex-col gap-5 text-left">
            <p class="text-[calc(14px*var(--text-scale))] text-(--text-dim) leading-relaxed m-0 whitespace-pre-wrap">
                {confirmState.message}
            </p>
            <div class="flex items-center justify-end gap-3 pt-2">
                <Button variant="ghost" size="md" onclick={() => confirmState.cancel()}>
                    {confirmState.cancelLabel}
                </Button>
                <Button
                    variant="primary"
                    size="md"
                    class={confirmState.danger
                        ? "bg-(--color-danger) hover:bg-(--color-danger-hover) border-none text-white min-w-[120px]"
                        : "min-w-[120px]"}
                    onclick={() => confirmState.confirm()}
                >
                    {confirmState.confirmLabel}
                </Button>
            </div>
        </div>
    {/snippet}
</Modal>
