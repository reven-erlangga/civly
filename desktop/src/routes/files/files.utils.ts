import type { ProcurementDocumentResult } from "../../features/management/procurement/shared/services/document.service";
import type { FolderDoc } from "./files.stores";

/** Pure helpers for the files explorer page (no state). */

/** Race a promise against a timeout so slow backends can't hang the page. */
export function withTimeout<T>(p: Promise<T>, ms: number, label: string): Promise<T> {
    return new Promise<T>((resolve, reject) => {
        const t = setTimeout(() => reject(new Error(`Timed out waiting for ${label}`)), ms);
        p.then((v) => { clearTimeout(t); resolve(v); })
         .catch((e) => { clearTimeout(t); reject(e); });
    });
}

/** Parse "10.5 MB" / "200 KB" display strings back to bytes. */
export function parseSizeToBytes(size: string): number | undefined {
    const m = size.trim().match(/^([\d.]+)\s*([A-Za-z]+)$/);
    if (!m) return undefined;
    const val = parseFloat(m[1]);
    const unit = m[2].toLowerCase();
    if (unit.includes("mb")) return val * 1024 * 1024;
    if (unit.includes("kb")) return val * 1024;
    if (unit.includes("gb")) return val * 1024 * 1024 * 1024;
    return val;
}

/** Display name for a document (explicit name, URL tail, or fallback). */
export function docLabel(doc: ProcurementDocumentResult): string {
    return doc.documentName || (doc.url ? doc.url.split("/").pop() : "") || "Document";
}

/** Uppercase extension without the dot, "DOC" when absent. */
export function fileExt(name: string): string {
    const parts = name.split(".");
    return parts.length > 1 ? parts.pop()!.toUpperCase() : "DOC";
}

/** Merge remote + local docs, de-duplicated by display name (remote wins). */
export function mergeDocs(
    remote: ProcurementDocumentResult[],
    local: FolderDoc[],
): FolderDoc[] {
    const byName = new Map(remote.map((d) => [docLabel(d), d]));
    for (const l of local) {
        const name = docLabel(l);
        if (!byName.has(name)) byName.set(name, l);
    }
    return Array.from(byName.values());
}

/** Read a File as a base64 data URL (rejects on read error). */
export function fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}
