import { writable, get } from "svelte/store";
import { t } from "$lib/utils/i18n";
import { invoke } from "@tauri-apps/api/core";
import { fetchProcurements } from "../../features/management/procurement/shared/services/procurement-repository.service";
import { fetchDocuments, type ProcurementDocumentResult } from "../../features/management/procurement/shared/services/document.service";
import { getLocalPreference, saveLocalOnly } from "../../shared/utils/sync.util";
import { projectsState } from "$lib/stores/projects/projects.svelte";
import { resolveServerUrl } from "@shared/utils/server-url.util";
import { withTimeout, parseSizeToBytes, mergeDocs, fileToBase64, fileExt } from "./files.utils";

function hasTauriBridge(): boolean {
    return typeof window !== "undefined" && typeof (window as any).__TAURI_INTERNALS__ !== "undefined";
}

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
    /**
     * Locally uploaded files keep their bytes in `content` (a data: URL) with no
     * `url` — same shape as ProjectFile. Previewing without it falls back to a
     * synthetic page instead of the real document.
     */
    content?: string;
    storagePath?: string;
    mimeType?: string;
}

export type FolderDoc = ProcurementDocumentResult & {
    notes?: string;
    content?: string;
    storagePath?: string;
};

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
        content: (f as any).content,
        storagePath: (f as any).storagePath,
        mimeType: (f as any).mimeType,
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
            // Local uploads may only have `content` (data: URL); surface it as
            // `url` so previews/downloads use the real bytes.
            url: f.url || f.content || "",
            content: f.content || undefined,
            storagePath: f.storagePath,
            mimeType: f.mimeType || f.type,
            documentName: f.name,
            fileSize: f.size ? parseSizeToBytes(f.size) : undefined,
            notes: f.notes,
            createdAt: f.uploadedAt,
        }));
}

/** Load folders + documents (remote first, local merged in). */
export async function load() {
    // Never blank out documents that are already on screen: the skeleton is
    // only for the first load (or an explicit retry with no data).
    if (Object.keys(get(docsByFolder)).length === 0) loading.set(true);
    error.set("");
    try {
        // Hard ceiling: a slow/hung local read must never leave the page on
        // its loading skeleton forever.
        await withTimeout(loadAll(), 20_000, "loadDocuments");
    } catch (err: any) {
        error.set(err?.message || t('files.loadFailed'));
    } finally {
        loading.set(false);
    }
}

async function loadAll(): Promise<void> {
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

    // Offline / local documents merge. Reading the persisted `docs_*` values
    // can be heavy (base64 files), so do it in parallel with a short cap
    // instead of one blocking read per procurement.
    const localResults = await Promise.all(
        [...procs.map((p) => p.id), "others"].map(async (id) => {
            const localFiles = await withTimeout(
                loadLocalDocs(id),
                4000,
                `localDocs_${id}`,
            ).catch(() => [] as FolderDoc[]);
            return [id, localFiles] as const;
        }),
    );
    for (const [id, localFiles] of localResults) {
        if (localFiles.length === 0) continue;
        folderMap[id] = mergeDocs(folderMap[id] || [], localFiles);
    }

    const othersDocs = folderMap["others"] || [];
    // The "others" folder always exists, even when empty.
    folderMap["others"] = othersDocs;
    initialFolders.push({ id: "others", name: "others", docCount: othersDocs.length });
    docsByFolder.set(folderMap);
    // Data is on screen now: never leave the page on its skeleton, even if a
    // later step of this load hangs.
    loading.set(false);

    // Update counts
    folders.set(initialFolders.map((f) => ({
        id: f.id,
        name: f.name,
        docCount: (folderMap[f.id] || []).length,
    })));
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
        mimeType: file.type || undefined,
    };

    if (hasTauriBridge()) {
        // Desktop: store bytes as a real file in the app-data attachments
        // directory and keep only metadata in preferences. Boot/search then
        // never load base64 blobs into JS memory; preview reads on demand.
        const storagePath = await invoke<string>("save_attachment_local", {
            fileName: file.name,
            base64Content: dataUrl,
            textContent: null,
        });
        newDoc.storagePath = storagePath;
    } else {
        // Browser fallback (dev/Playwright): keep data URL in localStorage.
        newDoc.url = dataUrl;
    }

    storedList.unshift(newDoc);
    await saveLocalOnly(`docs_${targetFolderId}`, JSON.stringify(storedList));

    // Reload documents
    await load();
}
