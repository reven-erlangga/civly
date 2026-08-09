import { deleteProcurement } from "../../shared/services/procurement-repository.service";
import { resolveServerUrl } from "@shared/utils/server-url.util";


/**
 * Delete a procurement (offline-first: queues locally, then best-effort sync).
 * Centralized here so every remove entry point uses the same flow.
 */
export async function deleteProcurementRemote(id: string): Promise<boolean> {
    return deleteProcurement(resolveServerUrl(), id);
}
