<script lang="ts">
    import { get } from "svelte/store";
    import { Button, DynamicIcon, Modal } from "$lib/components/atoms";
    import { buttons, layout, text } from "$lib/guidelines";
    import { t } from "$lib/utils/i18n";
    import {
        removeTarget,
        removeOpen,
        removeDeleting,
        removeError,
        closeConfirmDelete,
        confirmDelete,
    } from "../stores/remove-event.stores";
    import { eventStore } from "../../read/stores/event.stores";

    interface Props {
        /** Called after a successful delete with the removed event id. */
        onDeleted?: (id: string) => void;
    }

    let { onDeleted = () => {} }: Props = $props();

    async function handleDelete() {
        const target = get(removeTarget);
        const ok = await confirmDelete();
        if (ok && target) {
            eventStore.closeDetail();
            await eventStore.loadEvents();
            onDeleted(target.id);
        }
    }
</script>

<Modal
    open={$removeOpen}
    title={t('events.delete')}
    onClose={closeConfirmDelete}
    maxWidth="420px"
    panelPadding="24px"
>
    {#snippet children()}
        <div class="flex flex-col gap-4 p-4 text-left">
            <div class="flex items-center gap-3 text-(--color-danger)">
                <DynamicIcon name="m-trash" size={24} />
                <h3 class="{text.sectionHeading} m-0">
                    {t('events.delete')}
                </h3>
            </div>
            <p class="{text.subtitle} m-0">
                Apakah Anda yakin ingin menghapus event "
                <span class="font-bold text-[var(--text-main)]">
                    {$removeTarget?.title || ''}
                </span>
                "? Tindakan ini tidak bisa dibatalkan.
            </p>
            {#if $removeError}
                <p class="{text.dangerMessage} m-0">
                    {$removeError}
                </p>
            {/if}
            <div class={layout.modalFooter}>
                <Button variant="ghost" size="md" onclick={closeConfirmDelete}>
                    {t('common.cancel')}
                </Button>
                <Button
                    variant="primary"
                    size="md"
                    onclick={handleDelete}
                    disabled={$removeDeleting}
                    class={buttons.variants.dangerSolid}
                >
                    {#if $removeDeleting}
                        Menghapus...
                    {:else}
                        {t('common.delete')}
                    {/if}
                </Button>
            </div>
        </div>
    {/snippet}
</Modal>
