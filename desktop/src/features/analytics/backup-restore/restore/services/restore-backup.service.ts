import { restoreBackup } from "../../shared/services/backup-repository.service";
import { resolveServerUrl } from "@shared/utils/server-url.util";


/**
 * Restore a backup snapshot on the server.
 * Centralized here so every restore entry point uses the same flow.
 */
export async function restoreBackupNow(id: string): Promise<boolean> {
    return restoreBackup(resolveServerUrl(), id);
}
