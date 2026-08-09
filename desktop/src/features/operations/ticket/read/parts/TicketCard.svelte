<script lang="ts">
    import type { Ticket } from "../../shared/types/ticket.type";
    import { colors } from "$lib/guidelines";

    let { ticket, onOpen = (_t: Ticket) => {} } = $props<{
        ticket: Ticket;
        onOpen?: (t: Ticket) => void;
    }>();

    function statusColor(s: string) {
        const map: Record<string, string> = { 
            "IN_PROGRESS": "var(--accent)", "In Progress": "var(--accent)", 
            "OPEN": colors.warning, "Open": colors.warning, 
            "RESOLVED": colors.success, "Resolved": colors.success,
            "CLOSED": "var(--text-muted)"
        };
        return map[s] || "var(--text-dim)";
    }

    function priorityColor(p: string) {
        const map: Record<string, string> = { 
            "CRITICAL": "#ff2d55",
            "HIGH": colors.danger, "High": colors.danger, 
            "MEDIUM": colors.warning, "Medium": colors.warning, 
            "LOW": colors.success, "Low": colors.success 
        };
        return map[p] || "var(--text-dim)";
    }
</script>

<button
    class="glass-card p-4.5 rounded-[18px] flex flex-col gap-3.5 text-left cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-(--shadow-elevation-card-hover-soft) border border-[var(--glass-border)]"
    onclick={() => onOpen(ticket)}
>
    <div class="flex items-start justify-between gap-2">
        <div class="min-w-0 flex flex-col gap-1">
            <div class="text-[calc(14px*var(--text-scale))] font-extrabold text-[var(--text-main)] leading-tight truncate">{ticket.title}</div>
            <div class="text-[calc(11px*var(--text-scale))] font-extrabold text-[var(--accent)] font-['JetBrains_Mono',monospace]">{ticket.id}</div>
        </div>
        <div class="flex gap-1.5 shrink-0">
            <span class="px-2 py-[3px] rounded-[6px] text-[calc(10px*var(--text-scale))] font-extrabold uppercase" style="background: {statusColor(ticket.status)}20; color: {statusColor(ticket.status)}; border: 1px solid {statusColor(ticket.status)}30">{ticket.status}</span>
            <span class="px-2 py-[3px] rounded-[6px] text-[calc(10px*var(--text-scale))] font-extrabold uppercase" style="background: {priorityColor(ticket.priority)}20; color: {priorityColor(ticket.priority)}; border: 1px solid {priorityColor(ticket.priority)}30">{ticket.priority}</span>
        </div>
    </div>

    {#if ticket.description}
        <div class="text-[calc(12px*var(--text-scale))] text-[var(--text-dim)] font-medium line-clamp-2 leading-relaxed">
            {ticket.description}
        </div>
    {/if}

    <div class="flex items-center justify-between text-[calc(11px*var(--text-scale))] text-[var(--text-dim)] font-bold pt-1 border-t border-[var(--glass-border)]">
        <span>Pelapor: {ticket.createdBy || "System"}</span>
        <span>{ticket.createdAt ? new Date(ticket.createdAt).toLocaleDateString("id-ID") : "-"}</span>
    </div>
</button>
