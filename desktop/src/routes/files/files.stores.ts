import { writable } from "svelte/store";
import { fetchProcurements } from "../../features/management/procurement/shared/services/procurement-repository.service";
import { fetchDocuments, type ProcurementDocumentResult } from "../../features/management/procurement/shared/services/document.service";
import { getLocalPreference, saveLocalOnly } from "../../shared/utils/sync.util";
import { projectsState } from "$lib/stores/projects/projects.svelte";
import { resolveServerUrl } from "@shared/utils/server-url.util";
import { withTimeout, parseSizeToBytes, mergeDocs, fileToBase64, fileExt } from "./files.utils";

export interface FilesFolder {
    id: string;
    name: string;
    docCount: number;
}

export interface LocalDoc {
    id?: string;
    name: string;
    size?: string;
    type?: string;
    uploadedAt?: string;
    notes?: string;
    url?: string;
}

export type FolderDoc = ProcurementDocumentResult & { notes?: string };

/** State + data plumbing for the files explorer page (UI state stays in +page). */
export const folders = writable<FilesFolder[]>([]);
export const docsByFolder = writable<Record<string, FolderDoc[]>>({});
export const loading = writable(true);
export const error = writable("");

async function loadLocalDocs(procurementId: string): Promise<FolderDoc[]> {
    // Prefer in-memory project files (already loaded by detail page)
    const matched = projectsState.projects.find((p) => p.id === procurementId);
    const memoryFiles: LocalDoc[] = (matched?.files || []).map((f) => ({
        id: undefined,
        name: f.name,
        size: f.size,
        type: f.type,
        uploadedAt: f.uploadedAt,
        notes: (f as any).notes,
        url: f.url,
    }));

    // Also try persisted local preference
    let stored: LocalDoc[] = [];
    try {
        const raw = await getLocalPreference(`docs_${procurementId}`);
        if (raw) stored = JSON.parse(raw);
    } catch {
        stored = [];
    }

    const combined: LocalDoc[] = [...memoryFiles, ...stored];
    const seen = new Set<string>();
    return combined
        .filter((f) => {
            const key = f.name || f.id || "file";
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        })
        .map((f) => ({
            id: f.id || f.name || `local-${f.name}`,
            procurementId,
            url: f.url || "",
            documentName: f.name,
            fileSize: f.size ? parseSizeToBytes(f.size) : undefined,
            notes: f.notes,
            createdAt: f.uploadedAt,
        }));
}

/** Load folders + documents (remote first, local merged in). */
export async function load() {
    loading.set(true);
    error.set("");
    try {
        const serverUrl = resolveServerUrl();
        const procs = await withTimeout(
            fetchProcurements(serverUrl),
            10000,
            "fetchProcurements",
        ).catch(() => []);

        const folderMap: Record<string, FolderDoc[]> = {};
        const initialFolders: FilesFolder[] = procs.map((p) => ({ id: p.id, name: p.name, docCount: 0 }));

        // Fetch documents per procurement in parallel, each with its own
        // timeout, so one slow folder can never stall the whole page.
        const docResults = await Promise.all(
            procs.map(async (p) => {
                if (!serverUrl) return [p.id, []] as const;
                const docs = await withTimeout(
                    fetchDocuments(serverUrl, p.id),
                    8000,
                    `fetchDocuments_${p.id}`,
                ).catch(() => [] as ProcurementDocumentResult[]);
                return [p.id, docs] as const;
            }),
        );
        for (const [id, docs] of docResults) {
            folderMap[id as string] = docs as FolderDoc[];
        }

        // Offline / Local documents merge
        for (const p of procs) {
            const localFiles = await loadLocalDocs(p.id);
            if (localFiles.length > 0) {
                folderMap[p.id] = mergeDocs(folderMap[p.id] || [], localFiles);
            }
        }

        // Load standalone / Others documents
        const othersDocs = await loadLocalDocs("others");
        folderMap["others"] = othersDocs;

        initialFolders.push({ id: "others", name: "others", docCount: othersDocs.length });
        docsByFolder.set(folderMap);

        // Update counts
        folders.set(initialFolders.map((f) => ({
            id: f.id,
            name: f.name,
            docCount: (folderMap[f.id] || []).length,
        })));
    } catch (err: any) {
        error.set(err?.message || "Gagal memuat dokumen.");
    } finally {
        loading.set(false);
    }
}

/** Persist an uploaded file to the local "others" folder, then reload. */
export async function saveDocument(file: File, notes: string): Promise<void> {
    // Read file data as base64 data URL so it can be previewed/downloaded offline anytime
    let dataUrl = "";
    try {
        dataUrl = await fileToBase64(file);
    } catch (e) {
        dataUrl = "";
    }

    // Always persist to "others" folder
    const targetFolderId = "others";
    const existingRaw = await getLocalPreference(`docs_${targetFolderId}`);
    let storedList: LocalDoc[] = [];
    if (existingRaw) {
        try {
            storedList = JSON.parse(existingRaw);
        } catch {
            storedList = [];
        }
    }

    const newDoc: LocalDoc = {
        id: `doc-${Date.now()}`,
        name: file.name,
        size: `${(file.size / 1024).toFixed(1)} KB`,
        type: fileExt(file.name),
        uploadedAt: new Date().toISOString(),
        notes: notes.trim() || undefined,
        url: dataUrl,
    };

    storedList.unshift(newDoc);
    await saveLocalOnly(`docs_${targetFolderId}`, JSON.stringify(storedList));

    // Reload documents
    await load();
}
