<script lang="ts">
    import { t } from "$lib/utils/i18n";
    import { Button, DynamicIcon, Modal } from "$lib/components/atoms";
    import { buttons, layout, text } from "$lib/guidelines";
    import {
        removeTarget,
        removeOpen,
        removeDeleting,
        removeError,
        closeConfirmDelete,
        confirmDelete,
    } from "../stores/remove-ticket.stores";

    let { ticketStore }: {
        ticketStore: ReturnType<
            typeof import("../../read/stores/ticket.stores").createTicketStore
        >;
    } = $props();

    async function handleDelete() {
        const ok = await confirmDelete();
        if (ok) {
            ticketStore.loadTickets();
            ticketStore.closeDetailModal();
        }
    }
</script>

<Modal
    open={$removeOpen}
    title={t('ticket.deleteTicket')}
    onClose={closeConfirmDelete}
    maxWidth="420px"
    panelPadding="24px"
>
    {#snippet children()}
        <div class="flex flex-col gap-4 p-4 text-left">
            <div class="flex items-center gap-3 text-(--color-danger)">
                <DynamicIcon name="m-trash" size={24} />
                <h3 class="{text.sectionHeading} m-0">
                    {t('ticket.deleteTicket')}
                </h3>
            </div>
            <p class="{text.subtitle} m-0">
                Apakah Anda yakin ingin menghapus ticket "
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
