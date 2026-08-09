import { deleteTicket } from "../../shared/services/ticket-repository.service";
import { resolveServerUrl } from "@shared/utils/server-url.util";


/**
 * Delete a ticket (offline-first: queues locally, then best-effort sync).
 * Centralized here so every remove entry point uses the same flow.
 */
export async function deleteTicketRemote(id: string): Promise<boolean> {
    return deleteTicket(resolveServerUrl(), id);
}
