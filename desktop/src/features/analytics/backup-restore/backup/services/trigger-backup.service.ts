import { triggerBackup } from "../../shared/services/backup-repository.service";
import type { Backup } from "../../shared/types/backup.type";
import { resolveServerUrl } from "@shared/utils/server-url.util";


/**
 * Trigger a new backup snapshot on the server.
 * Centralized here so every backup entry point uses the same flow.
 */
export async function triggerBackupNow(): Promise<Backup> {
    return triggerBackup(resolveServerUrl());
}
