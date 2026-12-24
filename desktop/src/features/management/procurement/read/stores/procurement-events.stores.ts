import { projectsState } from "$lib/stores/projects/projects.svelte";
import { t } from "$lib/utils/i18n";
import { uiState } from "$lib/stores/ui/ui.svelte";
import { getLocalPreference, saveLocalOnly } from "@shared/utils/sync.util";
import { getLocalProject, saveLocalExtras } from "./procurement-detail.stores";
import { eventStore } from "../../../../operations/event/read/stores/event.stores";
import {
    createEvent,
    deleteEvent,
    fetchEventsByIds,
    fetchLocalEvents,
    updateEvent,
} from "../../../../operations/event/shared/services/event-repository.service";

/** Local (offline-first) event mutations for one procurement. */

export interface EventInput {
    title: string;
    /** Raw YYYY-MM-DD date string from the form. */
    dateStr: string;
    time: string;
    desc: string;
    location: string;
}

// ---- Calendar mirror (procurement event → events table / backend) ---- //

/** Build an ISO date-time from the procurement event's date parts + HH:mm time. */
function eventDateIso(year: number, month: number, day: number, time: string): string {
    const now = new Date();
    const [h, m] = (time || "09:00").split(":").map((v) => parseInt(v, 10));
    return new Date(
        year || now.getFullYear(),
        (month || now.getMonth() + 1) - 1,
        day || now.getDate(),
        Number.isFinite(h) ? h : 9,
        Number.isFinite(m) ? m : 0,
        0,
        0,
    ).toISOString();
}

/** The calendar has no location column, so keep it inside the description. */
function calendarDescription(desc: string, location: string): string {
    return [desc.trim(), location.trim() ? `Lokasi: ${location.trim()}` : ""]
        .filter(Boolean)
        .join("\n");
}

/** Calendar row payload for one procurement event. */
function calendarPayload(ev: any, projectId: string) {
    return {
        title: ev.title,
        description: calendarDescription(ev.description || "", ev.location || ""),
        eventDate: eventDateIso(ev.year, ev.month, ev.day, ev.startTime),
        projectId,
    };
}

async function isCalendarEventStored(calendarEventId: string): Promise<boolean> {
    try {
        const rows = await fetchLocalEvents();
        return rows.some((e) => e.id === calendarEventId && e.isStore);
    } catch {
        return false;
    }
}

/** Look up the mirrored calendar row (backend first, then local cache). */
async function findCalendarEvent(calendarEventId: string) {
    try {
        const serverUrl = uiState.serverUrl || "";
        if (serverUrl) {
            const remote = await fetchEventsByIds(serverUrl, [calendarEventId]).catch(() => []);
            if (remote.length > 0) return remote[0];
        }
        const local = await fetchLocalEvents().catch(() => []);
        return local.find((e) => e.id === calendarEventId) ?? null;
    } catch {
        return null;
    }
}

/** Reload the calendar store so an open Events tab shows the mirrored change. */
function refreshCalendar(): void {
    void Promise.resolve(eventStore.loadEvents()).catch(() => {});
}

/**
 * Mirror a procurement event into the events store so it shows up in the
 * calendar (and syncs to the backend). Best-effort: never blocks the UI.
 */
async function mirrorEvent(
    ev: any,
    projectId: string,
    linked: boolean,
): Promise<void> {
    try {
        if (!ev.calendarEventId) ev.calendarEventId = crypto.randomUUID();
        const payload = calendarPayload(ev, projectId);

        if (linked) {
            // Always upsert: the local row may already exist under this id, and
            // a plain update keeps the calendar copy in step with the event.
            await updateEvent(uiState.serverUrl || "", ev.calendarEventId, payload);
        } else {
            const created = await createEvent(uiState.serverUrl || "", {
                id: ev.calendarEventId,
                ...payload,
            });
            if (created?.id) ev.calendarEventId = created.id;
        }
    } catch (e) {
        console.warn("Failed to mirror procurement event to calendar:", e);
    }
}

/**
 * Backfill procurement events created before the calendar mirror existed, so
 * they appear in the calendar too. Idempotent.
 *
 * The event list is read from the preferences store (the source of truth for
 * a procurement's events) instead of the in-memory project mirror: the mirror
 * object may not be the same reference Svelte hands out while hydrating.
 */
export async function ensureEventsMirrored(projectId: string | null): Promise<boolean> {
    if (!projectId) return false;

    let events: any[] = [];
    try {
        const raw = await getLocalPreference(`events_${projectId}`);
        const parsed = raw ? JSON.parse(raw) : [];
        if (Array.isArray(parsed)) events = parsed;
    } catch {
        events = [];
    }
    if (events.length === 0) {
        events = getLocalProject(projectId)?.events ?? [];
    }
    if (events.length === 0) return false;

    let changed = false;
    for (const ev of events) {
        const expected = calendarPayload(ev, projectId);

        if (!ev.calendarEventId) {
            await mirrorEvent(ev, projectId, false);
            changed = true;
            continue;
        }

        // Repair stale mirrors: an edited event must not leave the calendar
        // copy on the old date/time.
        const row = await findCalendarEvent(ev.calendarEventId);
        const rowTime = row ? new Date(row.eventDate).getTime() : NaN;
        const expectedTime = new Date(expected.eventDate).getTime();
        const sameDate = !Number.isNaN(rowTime) && rowTime === expectedTime;
        const sameTitle = (row?.title || "") === expected.title;
        if (!row || !sameDate || !sameTitle) {
            await mirrorEvent(ev, projectId, true);
            changed = true;
        }
    }
    if (changed) {
        const matched = getLocalProject(projectId);
        if (matched) {
            matched.events = events;
            projectsState.projects = [...projectsState.projects];
        }
        // Persist the calendarEventId on each mirrored event.
        await saveLocalOnly(`events_${projectId}`, JSON.stringify(events));
        refreshCalendar();
    }
    return changed;
}

export async function submitEventLocal(
    projectId: string | null,
    input: EventInput,
    editing: { id?: string } | null,
): Promise<boolean> {
    if (!projectId) return false;
    const matched = getLocalProject(projectId);
    if (!matched) return false;

    const [yStr, mStr, dStr] = input.dateStr.split("-");
    const year = parseInt(yStr, 10) || new Date().getFullYear();
    const month = parseInt(mStr, 10) || (new Date().getMonth() + 1);
    const day = parseInt(dStr, 10) || new Date().getDate();

    if (!matched.events) matched.events = [];

    if (editing) {
        const ev = matched.events.find((e) => (e.id && e.id === editing.id) || e === editing);
        if (ev) {
            const wasLinked = !!ev.calendarEventId;
            ev.title = input.title.trim();
            ev.day = day;
            ev.month = month;
            ev.year = year;
            ev.description = input.desc.trim();
            ev.location = input.location.trim();
            ev.startTime = input.time;
            await mirrorEvent(ev, projectId, wasLinked);
        }
        projectsState.addActivity(
            projectId,
            t('procurement.eventUpdated'),
            t('procurement.eventRescheduledNamed', { name: input.title.trim(), date: input.dateStr, time: input.time }),
            "User",
            "info"
        );
    } else {
        const created: any = {
            id: `EV-${Date.now()}`,
            title: input.title.trim(),
            day,
            month,
            year,
            description: input.desc.trim(),
            location: input.location.trim(),
            startTime: input.time
        };
        matched.events.push(created);
        await mirrorEvent(created, projectId, false);
        projectsState.addActivity(
            projectId,
            t('procurement.eventAdded'),
            t('procurement.eventScheduledNamed', { name: input.title.trim(), date: input.dateStr, time: input.time }),
            "User",
            "info"
        );
    }
    projectsState.projects = [...projectsState.projects];
    await saveLocalExtras(projectId);
    refreshCalendar();
    return true;
}

export async function deleteEventLocal(projectId: string | null, eventId: string): Promise<boolean> {
    if (!projectId) return false;
    const matched = getLocalProject(projectId);
    if (!matched) return false;
    const target = (matched.events || []).find((e) => e.id === eventId);
    if (!target) return false;
    matched.events = (matched.events || []).filter((e) => e.id !== eventId);
    if (target.calendarEventId) {
        const stored = await isCalendarEventStored(target.calendarEventId);
        await deleteEvent(stored ? (uiState.serverUrl || "") : "", target.calendarEventId).catch(() => {});
    }
    projectsState.projects = [...projectsState.projects];
    projectsState.addActivity(
        projectId,
        t('procurement.eventDeletedTitle'),
        t('procurement.eventDeletedNamed', { name: target.title }),
        "User",
        "warning"
    );
    await saveLocalExtras(projectId);
    refreshCalendar();
    return true;
}
