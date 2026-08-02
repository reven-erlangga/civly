<script lang="ts">
    import Modal from "$lib/components/atoms/Modal.svelte";
    import type { Event } from "../types/event.type";
    import { t } from "$lib/utils/i18n";

    let {
        open = false,
        event = null,
        onClose = () => {},
        onEdit = () => {},
        onDelete = () => {}
    } = $props<{
        open?: boolean;
        event?: Event | null;
        onClose?: () => void;
        onEdit?: () => void;
        onDelete?: () => void;
    }>();

    function formatDate(isoString: string): string {
        const d = new Date(isoString);
        return d.toLocaleDateString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    }
</script>

<Modal open={open} title="" onClose={onClose} maxWidth="560px" panelPadding="30px" overlayBlur="8px">
    {#snippet children()}
        {#if event}
            <div class="detail-shell">
                <div class="detail-header">
                    <h2>{event.title}</h2>
                    <p class="event-date">{formatDate(event.eventDate)}</p>
                </div>

                <div class="detail-body">
                    <section class="detail-section">
                        <span class="section-label">{t('properties.description')}</span>
                        <p>{event.description || "No detailed description available for this event yet."}</p>
                    </section>
                </div>

                <div class="action-row">
                    <button class="action-button danger" type="button" onclick={onDelete}>Delete</button>
                    <button class="action-button primary" type="button" onclick={onEdit}>Edit Event</button>
                </div>
            </div>
        {/if}
    {/snippet}
</Modal>

<style>
    .detail-shell {
        display: flex;
        flex-direction: column;
        gap: 24px;
    }

    .detail-header {
        display: flex;
        flex-direction: column;
        gap: 10px;
    }

    .detail-header h2 {
        margin: 0;
        font-size: 28px;
        font-weight: 800;
        letter-spacing: -0.03em;
        line-height: 1.05;
    }

    .detail-header p,
    .detail-section p {
        margin: 0;
        font-size: 14px;
        line-height: 1.7;
        color: var(--text-main);
    }

    .detail-body {
        display: flex;
        flex-direction: column;
        gap: 20px;
    }

    .detail-section {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 16px 18px;
        border-radius: 16px;
        background: var(--bg-card);
        border: 1px solid var(--glass-border);
    }

    .section-label {
        font-size: 11px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.1em;
        color: var(--text-dim);
    }

    .action-row {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
    }

    .action-button {
        height: 40px;
        padding: 0 16px;
        border-radius: 12px;
        font-size: 13px;
        font-weight: 700;
        transition: all 0.2s cubic-bezier(0.22, 1, 0.36, 1);
    }

    .action-button.danger {
        color: #ff453a;
        background: rgba(255, 69, 58, 0.08);
    }

    .action-button.primary {
        color: #fff;
        background: var(--accent);
        box-shadow: 0 8px 20px rgba(10, 132, 255, 0.18);
    }
</style>
