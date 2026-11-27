import { projectsState } from "$lib/stores/projects/projects.svelte";
import { getLocalProject, saveLocalExtras } from "./procurement-detail.stores";

/** Local (offline-first) event mutations for one procurement. */

export interface EventInput {
    title: string;
    /** Raw YYYY-MM-DD date string from the form. */
    dateStr: string;
    time: string;
    desc: string;
    location: string;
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
            ev.title = input.title.trim();
            ev.day = day;
            ev.month = month;
            ev.year = year;
            ev.description = input.desc.trim();
            ev.location = input.location.trim();
            ev.startTime = input.time;
        }
        projectsState.addActivity(
            projectId,
            "Event Diperbarui",
            `Event "${input.title.trim()}" telah diubah jadwalnya menjadi ${input.dateStr} pukul ${input.time}.`,
            "User",
            "info"
        );
    } else {
        matched.events.push({
            id: `EV-${Date.now()}`,
            title: input.title.trim(),
            day,
            month,
            year,
            description: input.desc.trim(),
            location: input.location.trim(),
            startTime: input.time
        });
        projectsState.addActivity(
            projectId,
            "Event Baru Ditambahkan",
            `Event "${input.title.trim()}" telah dijadwalkan pada ${input.dateStr} pukul ${input.time}.`,
            "User",
            "info"
        );
    }
    projectsState.projects = [...projectsState.projects];
    await saveLocalExtras(projectId);
    return true;
}

export async function deleteEventLocal(projectId: string | null, eventId: string): Promise<boolean> {
    if (!projectId) return false;
    const matched = getLocalProject(projectId);
    if (!matched) return false;
    const target = (matched.events || []).find((e) => e.id === eventId);
    if (!target) return false;
    matched.events = (matched.events || []).filter((e) => e.id !== eventId);
    projectsState.projects = [...projectsState.projects];
    projectsState.addActivity(
        projectId,
        "Event Dihapus",
        `Event "${target.title}" telah dihapus dari jadwal.`,
        "User",
        "warning"
    );
    await saveLocalExtras(projectId);
    return true;
}
