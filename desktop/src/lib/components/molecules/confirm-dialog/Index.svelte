<script lang="ts">
    import { confirmState } from "$lib/stores/confirm/confirm.svelte";
    import { Button } from "$lib/components/atoms/button";
    import { Modal } from "$lib/components/atoms/modal";
    import { buttons, layout } from "$lib/guidelines";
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
            <div class={layout.modalFooter}>
                <Button variant="ghost" size="md" onclick={() => confirmState.cancel()}>
                    {confirmState.cancelLabel}
                </Button>
                <Button
                    variant="primary"
                    size="md"
                    class={confirmState.danger
                        ? buttons.variants.dangerSolid
                        : "min-w-[120px]"}
                    onclick={() => confirmState.confirm()}
                >
                    {confirmState.confirmLabel}
                </Button>
            </div>
        </div>
    {/snippet}
</Modal>
