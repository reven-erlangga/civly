import { deleteProject } from "../../shared/services/project.service";
import { resolveServerUrl } from "@shared/utils/server-url.util";


/**
 * Delete a project (offline-first: queues locally, then best-effort sync).
 * Centralized here so every remove entry point uses the same flow.
 */
export async function deleteProjectRemote(id: string): Promise<boolean> {
    return deleteProject(resolveServerUrl(), id);
}
