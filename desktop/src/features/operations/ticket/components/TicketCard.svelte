<script lang="ts">
    import type { Ticket } from "../types/ticket.type";

    let { ticket, onOpen = (_t: Ticket) => {} } = $props<{
        ticket: Ticket;
        onOpen?: (t: Ticket) => void;
    }>();

    function statusColor(s: string) {
        const map: Record<string, string> = { 
            "IN_PROGRESS": "var(--accent)", "In Progress": "var(--accent)", 
            "OPEN": "#ff9500", "Open": "#ff9500", 
            "RESOLVED": "#34c759", "Resolved": "#34c759",
            "CLOSED": "var(--text-muted)"
        };
        return map[s] || "var(--text-dim)";
    }

    function priorityColor(p: string) {
        const map: Record<string, string> = { 
            "CRITICAL": "#ff2d55",
            "HIGH": "#ff3b30", "High": "#ff3b30", 
            "MEDIUM": "#ff9500", "Medium": "#ff9500", 
            "LOW": "#34c759", "Low": "#34c759" 
        };
        return map[p] || "var(--text-dim)";
    }
</script>

<button
    class="glass-card p-4.5 rounded-[18px] flex flex-col gap-3.5 text-left cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(0,0,0,0.06)] border border-[var(--glass-border)]"
    onclick={() => onOpen(ticket)}
>
    <div class="flex items-start justify-between gap-2">
        <div class="min-w-0 flex flex-col gap-1">
            <div class="text-[14px] font-extrabold text-[var(--text-main)] leading-tight truncate">{ticket.title}</div>
            <div class="text-[11px] font-extrabold text-[var(--accent)] font-['JetBrains_Mono',monospace]">{ticket.id}</div>
        </div>
        <div class="flex gap-1.5 shrink-0">
            <span class="px-2 py-[3px] rounded-[6px] text-[10px] font-extrabold uppercase" style="background: {statusColor(ticket.status)}20; color: {statusColor(ticket.status)}; border: 1px solid {statusColor(ticket.status)}30">{ticket.status}</span>
            <span class="px-2 py-[3px] rounded-[6px] text-[10px] font-extrabold uppercase" style="background: {priorityColor(ticket.priority)}20; color: {priorityColor(ticket.priority)}; border: 1px solid {priorityColor(ticket.priority)}30">{ticket.priority}</span>
        </div>
    </div>

    {#if ticket.description}
        <div class="text-[12px] text-[var(--text-dim)] font-medium line-clamp-2 leading-relaxed">
            {ticket.description}
        </div>
    {/if}

    <div class="flex items-center justify-between text-[11px] text-[var(--text-dim)] font-bold pt-1 border-t border-[var(--glass-border)]">
        <span>Pelapor: {ticket.createdBy || "System"}</span>
        <span>{ticket.createdAt ? new Date(ticket.createdAt).toLocaleDateString("id-ID") : "-"}</span>
    </div>
</button>
