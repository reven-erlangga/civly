import { projectsState } from "$lib/stores/projects/projects.svelte";
import { t } from "$lib/utils/i18n";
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
        task.completed ? t('procurement.taskDone') : t('procurement.taskReopened'),
        task.completed
            ? t('procurement.taskMarkedDoneNamed', { name: task.name })
            : t('procurement.taskMarkedNotDoneNamed', { name: task.name }),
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
        t('procurement.taskDeleted'),
        t('procurement.taskDeletedNamed', { name: task.name }),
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
            t('procurement.taskAddedTitle'),
            t('procurement.taskAddedNamed', { name: data.name }),
            "User",
            "info"
        );
    }
    await saveLocalExtras(projectId);
    return true;
}
