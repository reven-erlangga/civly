import { projectsState, type Project } from "$lib/stores/projects/projects.svelte";
import type {
    Procurement,
    ProcurementAsset,
    ProcurementMilestone,
} from "../../shared/types/procurement.type";
import { saveLocalOnly, getLocalPreference } from "@shared/utils/sync.util";
import {
    fetchActivities,
    fetchMilestones,
    type Activity,
} from "../../shared/services/milestone.service";
import { fetchAssets } from "../../shared/services/asset.service";
import {
    fetchDocuments,
    type ProcurementDocumentResult,
} from "../../shared/services/document.service";

/**
 * Shared plumbing for the procurement detail view: local-mirror resolution,
 * local persistence, and extras loading. Imported by the domain stores
 * (tasks / assets / events / documents) so the guard → mutate → activity →
 * save pattern lives in exactly one place.
 */

/** Resolve the local mirror of a procurement (null when absent). */
export function getLocalProject(projectId: string | null): Project | null {
    if (!projectId) return null;
    return projectsState.projects.find((p) => p.id === projectId) ?? null;
}

/** Persist tasks/docs/events/activities of one local procurement. */
export async function saveLocalExtras(projectId: string): Promise<void> {
    if (!projectId) return;
    try {
        const matched = getLocalProject(projectId);
        if (matched) {
            await saveLocalOnly(`tasks_${projectId}`, JSON.stringify(matched.tasks || []));
            await saveLocalOnly(`docs_${projectId}`, JSON.stringify(matched.files || []));
            await saveLocalOnly(`events_${projectId}`, JSON.stringify(matched.events || []));
            await saveLocalOnly(`activities_${projectId}`, JSON.stringify(matched.activities || []));
        }
    } catch (e) {
        console.error("Failed to save local data to preferences:", e);
    }
}

/** Persist the assets list of one procurement (lives in component state). */
export async function saveAssets(projectId: string, assets: ProcurementAsset[]): Promise<void> {
    if (!projectId) return;
    try {
        await saveLocalOnly(`assets_${projectId}`, JSON.stringify(assets));
    } catch (e) {
        console.error("Failed to save local data to preferences:", e);
    }
}

/**
 * Ensure the local mirror exists, hydrate it from preferences.
 * Returns the assets list for component state.
 */
export async function loadLocalExtras(
    projectId: string,
    project: Procurement | null,
): Promise<{ assets: ProcurementAsset[] }> {
    let assets: ProcurementAsset[] = [];
    try {
        let p = getLocalProject(projectId);
        if (!p) {
            p = {
                id: projectId,
                name: project?.name || "",
                companyId: project?.clientId || "",
                company: project?.client?.name || "-",
                description: project?.description || "",
                status: "In Progress",
                priority: "Medium",
                dueDate: project?.deadline || "-",
                budget: project?.budget ? `Rp ${Number(project.budget).toLocaleString("id-ID")}` : "0",
                manager: {
                    name: project?.officer?.name || "-",
                    role: project?.officer?.title || "-",
                    email: project?.officer?.email?.censored || "",
                    phone: project?.officer?.phone?.censored || "",
                    nip: "",
                    department: "",
                    avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${project?.officer?.name || 'Aria'}`
                },
                tasks: [],
                assets: [],
                files: [],
                activities: [],
                events: []
            };
            projectsState.projects.push(p);
            projectsState.projects = [...projectsState.projects];
        } else if (project && (!p.name || p.name === "")) {
            p.name = project.name;
            p.companyId = project.clientId || "";
            p.company = project.client?.name || "-";
            p.description = project.description || "";
            p.dueDate = project.deadline || "-";
            p.budget = project.budget ? `Rp ${Number(project.budget).toLocaleString("id-ID")}` : "0";
        }

        const [storedTasks, storedDocs, storedEvents, storedActivities, storedAssets] = await Promise.all([
            getLocalPreference(`tasks_${projectId}`),
            getLocalPreference(`docs_${projectId}`),
            getLocalPreference(`events_${projectId}`),
            getLocalPreference(`activities_${projectId}`),
            getLocalPreference(`assets_${projectId}`),
        ]);

        if (p) {
            if (storedTasks) p.tasks = JSON.parse(storedTasks);
            if (storedDocs) p.files = JSON.parse(storedDocs);
            if (storedEvents) p.events = JSON.parse(storedEvents);
            if (storedActivities) p.activities = JSON.parse(storedActivities);
            projectsState.projects = [...projectsState.projects];
        }
        if (storedAssets) {
            const parsed = JSON.parse(storedAssets);
            if (Array.isArray(parsed) && parsed.length > 0) {
                assets = parsed;
            }
        }
    } catch (e) {
        console.error("Failed to load local data from preferences:", e);
    }
    return { assets };
}

export interface RemoteExtras {
    milestones: ProcurementMilestone[];
    assets: ProcurementAsset[];
    documents: ProcurementDocumentResult[];
    activities: Activity[];
}

/** Fetch remote extras; never throws (per-source fallback to []). */
export async function fetchRemoteExtras(serverUrl: string, id: string): Promise<RemoteExtras> {
    const [milestones, assets, documents, activities] = await Promise.all([
        fetchMilestones(serverUrl, id).catch(() => []),
        fetchAssets(serverUrl, id).catch(() => []),
        fetchDocuments(serverUrl, id).catch(() => []),
        fetchActivities(serverUrl, id).catch(() => [])
    ]);
    return { milestones, assets, documents, activities };
}
