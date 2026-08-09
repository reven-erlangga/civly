import { deleteEvent } from "../../shared/services/event-repository.service";
import { resolveServerUrl } from "@shared/utils/server-url.util";


/**
 * Delete an event (offline-first: deletes from local SQLite, queues sync).
 * Centralized here so every remove entry point uses the same flow.
 */
export async function deleteEventRemote(id: string): Promise<boolean> {
    return deleteEvent(resolveServerUrl(), id);
}
