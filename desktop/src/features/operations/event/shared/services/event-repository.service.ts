import { invoke } from "@tauri-apps/api/core";
import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import { formatGraphqlUrl, getDeviceHeaders, syncMutation, enqueueAndSync, registerSyncMutation } from "@shared/utils/sync.util";
import { EVENTS_QUERY } from "../../read/graphql/events.graphql";
import { EVENTS_BY_IDS_QUERY } from "../../read/graphql/events-by-ids.graphql";
import { CREATE_EVENT_MUTATION } from "../../create/graphql/create-event.graphql";
import { UPDATE_EVENT_MUTATION } from "../../edit/graphql/update-event.graphql";
import { DELETE_EVENT_MUTATION } from "../../remove/graphql/delete-event.graphql";
import type { Event, CreateEventInput, UpdateEventInput } from "../types/event.type";
import {
    deleteEventLocalRow,
    isTauriRuntime,
    listEventsLocal,
    saveEventLocalRow,
    saveEventSnapshotLocal,
} from "./local-event-store.util";

// Register mutations for offline queue processing
registerSyncMutation("event", "create", CREATE_EVENT_MUTATION);
registerSyncMutation("event", "update", UPDATE_EVENT_MUTATION);
registerSyncMutation("event", "delete", DELETE_EVENT_MUTATION);

function mapLocalEvent(e: any): Event {
    return {
        id: e.id,
        title: e.title || "",
        description: e.description || undefined,
        eventDate: e.event_date || new Date().toISOString(),
        projectId: e.project_id || undefined,
        createdAt: e.created_at || undefined,
        isStore: e.is_store === true || e.is_store === 1,
    };
}

// ======================== LOCAL SQLITE (Tauri) ========================

export async function fetchLocalEvents(month?: number, year?: number): Promise<Event[]> {
    if (!isTauriRuntime()) {
        return listEventsLocal(month, year).map(mapLocalEvent);
    }
    try {
        const events = await invoke<any[]>("list_events", { month: month ?? 0, year: year ?? 0 });
        return (events || []).map(mapLocalEvent);
    } catch (e) {
        console.warn("Failed to load events from local DB:", e);
        return [];
    }
}

export async function saveEventLocal(input: CreateEventInput, existingId?: string): Promise<Event> {
    const id = existingId ?? input.id ?? `temp-${crypto.randomUUID()}`;
    const payload = { id, ...input };
    if (!isTauriRuntime()) {
        return mapLocalEvent(saveEventLocalRow(payload));
    }
    try {
        const created = await invoke<any>("save_event", { payload });
        return mapLocalEvent(created);
    } catch (e) {
        console.warn("save_event local failed:", e);
        return {
            id,
            title: input.title,
            description: input.description,
            eventDate: input.eventDate,
            projectId: input.projectId,
        } as Event;
    }
}

export async function saveEventSync(event: Event): Promise<void> {
    if (!isTauriRuntime()) {
        saveEventSnapshotLocal({
            id: event.id,
            title: event.title,
            description: event.description,
            event_date: event.eventDate,
            project_id: event.projectId,
            is_store: true,
            created_at: event.createdAt,
        });
        return;
    }
    try {
        await invoke("save_event_sync", { event });
    } catch (e) {
        console.warn("save_event_sync failed:", e);
    }
}

export async function deleteEventLocal(id: string): Promise<void> {
    if (!isTauriRuntime()) {
        deleteEventLocalRow(id);
        return;
    }
    try {
        await invoke("delete_event", { id });
    } catch (e) {
        console.warn("delete_event failed:", e);
    }
}

// ======================== BACKEND SYNC (GraphQL) ========================

/** Load from local DB first (works offline), then sync backend and cache. */
export async function fetchEvents(serverUrl: string, month?: number, year?: number): Promise<Event[]> {
    // 1. Load from local DB immediately
    const localEvents = await fetchLocalEvents(month, year);
    if (!serverUrl) return localEvents;

    // 2. Fetch from backend and cache locally
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const variables: { month?: number; year?: number } = {};
        if (month !== undefined) variables.month = month;
        if (year !== undefined) variables.year = year;

        const result = await client.query<{ events: Event[] }>({
            query: EVENTS_QUERY,
            variables,
            fetchPolicy: "network-only",
            context: { headers }
        });

        const backendEvents = result.data?.events ?? [];
        // Cache backend events locally so they survive offline reloads.
        for (const ev of backendEvents) {
            await saveEventSync(ev);
        }

        // Garbage-collect stale temp rows synced via the offline queue: the queue
        // path marks is_store=1 but can't cache the backend real-id copy or delete
        // the temp row, so such a row lingers forever. A temp-* row that was
        // stored has definitely been synced, so its copy now lives on the backend;
        // delete it (best-effort) rather than leave dead rows in the DB.
        const backendIds = new Set(backendEvents.map(e => e.id));
        for (const local of localEvents) {
            if (local.id.startsWith("temp-") && local.isStore && !backendIds.has(local.id)) {
                deleteEventLocal(local.id).catch(() => {});
            }
        }

        // Merge with dedup: keep only local events that aren't yet on the backend
        // and haven't been stored. A synced temp-id row (is_store=1) is dropped in
        // favour of its backend copy, avoiding duplicates.
        const pendingLocal = localEvents.filter(
            (e) => !backendIds.has(e.id) && !e.isStore
        );
        return [...backendEvents, ...pendingLocal];
    } catch {
        // Backend unavailable — return local cache
        return localEvents;
    }
}

export async function fetchEventsByIds(serverUrl: string, ids: string[]): Promise<Event[]> {
    if (!serverUrl || !ids.length) return [];
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);

    try {
        const result = await client.query<{ eventsByIds: Event[] }>({
            query: EVENTS_BY_IDS_QUERY,
            variables: { ids },
            fetchPolicy: "network-only",
            context: { headers }
        });

        return result.data?.eventsByIds ?? [];
    } catch (error) {
        throw error instanceof Error ? error : new Error(String(error));
    }
}

/** Save to local SQLite first (offline-first), then queue sync to backend. */
export async function createEvent(serverUrl: string, input: CreateEventInput): Promise<Event> {
    // 1. Save to local SQLite first
    const localEvent = await saveEventLocal(input);

    // 2. Queue sync to backend (fire-and-forget)
    if (serverUrl) {
        syncMutation<{ createEvent: Event }>(
            CREATE_EVENT_MUTATION,
            {
                input: {
                    // Keep the client-provided UUID so the local row and the
                    // backend row stay the same record after a sync.
                    ...(localEvent.id.startsWith("temp-") ? {} : { id: localEvent.id }),
                    title: localEvent.title,
                    description: localEvent.description,
                    eventDate: localEvent.eventDate,
                    projectId: localEvent.projectId,
                }
            },
            "event",
            "create",
            serverUrl
        ).then(result => {
            if (result.success && result.data?.createEvent) {
                const backendEvent = result.data.createEvent;
                // Reconcile: store the backend copy and drop the temp-id row so
                // the DB doesn't accumulate a duplicate for every offline event.
                saveEventSync(backendEvent).then(() => {
                    // Same client-provided UUID: don't delete the row we just stored.
                    if (backendEvent.id !== localEvent.id) deleteEventLocal(localEvent.id);
                }).catch(() => {});
            }
        }).catch(() => {});
    }

    return localEvent;
}

/** Save to local SQLite first (offline-first), then queue sync to backend. */
export async function updateEvent(serverUrl: string, id: string, input: UpdateEventInput): Promise<Event> {
    // 1. Update local SQLite first (upsert with current id)
    const payload: CreateEventInput = {
        title: input.title ?? "",
        description: input.description,
        eventDate: input.eventDate ?? new Date().toISOString(),
        projectId: input.projectId,
    };
    await saveEventLocal(payload, id);

    // 2. Queue sync to backend (fire-and-forget)
    if (serverUrl && !id.startsWith("temp-")) {
        syncMutation<{ updateEvent: Event }>(
            UPDATE_EVENT_MUTATION,
            { id, input },
            "event",
            "update",
            serverUrl
        ).catch(() => {});
    }

    return { id, ...payload } as Event;
}

/** Delete from local SQLite first (offline-first), then queue sync to backend. */
export async function deleteEvent(serverUrl: string, id: string): Promise<boolean> {
    // 1. Delete from local SQLite first
    await deleteEventLocal(id);

    // 2. Queue sync to backend (fire-and-forget)
    if (serverUrl && !id.startsWith("temp-")) {
        enqueueAndSync("event", "delete", { id }, serverUrl).catch(() => {});
    }
    return true;
}
