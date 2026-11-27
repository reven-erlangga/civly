import { projectsState } from "$lib/stores/projects/projects.svelte";
import { getLocalProject, saveLocalExtras } from "./procurement-detail.stores";

/** Local (offline-first) task/milestone mutations for one procurement. */

export interface TaskInput {
    name: string;
    description?: string | null;
    targetDate?: string | null;
    targetTime?: string | null;
}

export async function toggleTaskLocal(projectId: string | null, taskId: string): Promise<boolean> {
    if (!projectId) return false;
    const matched = getLocalProject(projectId);
    if (!matched) return false;
    const task = matched.tasks.find((t) => t.id === taskId);
    if (!task) return false;
    task.completed = !task.completed;
    projectsState.projects = [...projectsState.projects];
    projectsState.addActivity(
        projectId,
        task.completed ? "Tugas Selesai" : "Tugas Dibuka Kembali",
        `Tugas "${task.name}" ditandai sebagai ${task.completed ? 'selesai' : 'belum selesai'}.`,
        "User",
        task.completed ? "success" : "info"
    );
    await saveLocalExtras(projectId);
    return true;
}

export async function deleteTaskLocal(projectId: string | null, taskId: string): Promise<boolean> {
    if (!projectId) return false;
    const matched = getLocalProject(projectId);
    if (!matched) return false;
    const task = matched.tasks.find((t) => t.id === taskId);
    if (!task) return false;
    matched.tasks = matched.tasks.filter((t) => t.id !== taskId);
    projectsState.projects = [...projectsState.projects];
    projectsState.addActivity(
        projectId,
        "Tugas Dihapus",
        `Tugas "${task.name}" telah dihapus secara lokal.`,
        "User",
        "warning"
    );
    await saveLocalExtras(projectId);
    return true;
}

export async function upsertMilestoneLocal(
    projectId: string | null,
    data: TaskInput,
    editingId: string | null,
): Promise<boolean> {
    if (!projectId) return false;
    const matched = getLocalProject(projectId);
    if (!matched) return false;
    if (editingId) {
        const task = matched.tasks.find((t) => t.id === editingId);
        if (task) {
            task.name = data.name;
            task.description = data.description || "";
            task.targetDate = data.targetDate || "";
            task.targetTime = data.targetTime || "";
        }
    } else {
        matched.tasks.push({
            id: `T-${Date.now()}`,
            name: data.name,
            description: data.description || "",
            targetDate: data.targetDate || "",
            targetTime: data.targetTime || "",
            completed: false
        });
        projectsState.projects = [...projectsState.projects];
        projectsState.addActivity(
            projectId,
            "Tugas Baru Ditambahkan",
            `Tugas "${data.name}" telah ditambahkan ke pengadaan.`,
            "User",
            "info"
        );
    }
    await saveLocalExtras(projectId);
    return true;
}
