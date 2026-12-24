import { invoke } from "@tauri-apps/api/core";
import { t } from "$lib/utils/i18n";
import { getAllLocalPreferences } from "@shared/utils/sync.util";

/**
 * Offline search over the local preferences store for content that does not
 * live in a SQL table (documents and calendar events are persisted per
 * procurement as JSON): `docs_<procurementId>` and `events_<procurementId>`.
 *
 * Works in both runtimes: Tauri reads the SQLite preferences, the browser reads
 * localStorage.
 */

export type ContentHit =
    | {
          kind: "document";
          id: string;
          title: string;
          subtitle: string;
          projectId?: string;
      }
    | {
          kind: "event";
          id: string;
          title: string;
          subtitle: string;
          projectId: string;
      };

type PrefMap = Record<string, string>;

function parseList(raw: string | undefined): any[] {
    if (!raw) return [];
    try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function includes(haystack: unknown, needle: string): boolean {
    return typeof haystack === "string" && haystack.toLowerCase().includes(needle);
}

function preferences(): Promise<PrefMap> {
    return getAllLocalPreferences().catch(() => ({}) as PrefMap);
}

/** Search documents saved under `docs_*` (per procurement, plus "others"). */
function documentHits(prefs: PrefMap, query: string, limit: number): ContentHit[] {
    const hits: ContentHit[] = [];
    for (const [key, raw] of Object.entries(prefs)) {
        if (!key.startsWith("docs_")) continue;
        if (hits.length >= limit) break;
        const projectId = key.slice("docs_".length);
        for (const doc of parseList(raw)) {
            if (hits.length >= limit) break;
            const name = String(doc?.name || doc?.documentName || "").trim();
            if (!name) continue;
            if (!includes(name, query) && !includes(doc?.notes, query)) continue;
            hits.push({
                kind: "document",
                id: `${projectId}::${name}`,
                title: name,
                subtitle: doc?.notes ? String(doc.notes) : projectId === "others" ? t('quickCreate.documents') : t('search.localDocumentsLabel'),
                projectId: projectId === "others" ? undefined : projectId,
            });
        }
    }
    return hits;
}

/** Search calendar events saved under `events_*` (per procurement). */
function eventHits(prefs: PrefMap, query: string, limit: number): ContentHit[] {
    const hits: ContentHit[] = [];
    for (const [key, raw] of Object.entries(prefs)) {
        if (!key.startsWith("events_")) continue;
        if (hits.length >= limit) break;
        const projectId = key.slice("events_".length);
        for (const event of parseList(raw)) {
            if (hits.length >= limit) break;
            const title = String(event?.title || "").trim();
            if (!title) continue;
            if (
                !includes(title, query) &&
                !includes(event?.description, query) &&
                !includes(event?.location, query)
            ) {
                continue;
            }
            const date = [event?.day, event?.month, event?.year]
                .filter((v: unknown) => v !== undefined && v !== null && v !== "")
                .join("/");
            hits.push({
                kind: "event",
                id: `${projectId}::${event?.id ?? title}`,
                title,
                subtitle: [date, event?.startTime].filter(Boolean).join(" "),
                projectId,
            });
        }
    }
    return hits;
}

export async function searchLocalContent(
    query: string,
    limit = 5,
): Promise<ContentHit[]> {
    const needle = query.trim().toLowerCase();
    if (needle.length < 2) return [];
    // Desktop: search in Rust so base64 document blobs never cross IPC into JS.
    try {
        const hits = await invoke<ContentHit[]>("local_content_search", {
            query: needle,
            limit,
        });
        if (Array.isArray(hits)) return hits;
    } catch {
        // Browser fallback below.
    }
    const prefs = await preferences();
    return [
        ...documentHits(prefs, needle, limit),
        ...eventHits(prefs, needle, limit),
    ];
}
