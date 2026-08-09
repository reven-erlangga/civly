import { deleteBackup } from "../../shared/services/backup-repository.service";
import { resolveServerUrl } from "@shared/utils/server-url.util";


/**
 * Delete a backup snapshot on the server.
 * Centralized here so every remove entry point uses the same flow.
 */
export async function deleteBackupNow(id: string): Promise<boolean> {
    return deleteBackup(resolveServerUrl(), id);
}
