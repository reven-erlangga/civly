import { projectsState } from "$lib/stores/projects/projects.svelte";
import { t } from "$lib/utils/i18n";
import { getLocalProject, saveLocalExtras } from "./procurement-detail.stores";

/** Local (offline-first) document mutations for one procurement. */

function readAsDataURL(file: File): Promise<string> {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => resolve("");
        reader.readAsDataURL(file);
    });
}

/** Store file contents locally; returns how many files were stored. */
export async function uploadFilesLocal(projectId: string | null, files: File[]): Promise<number> {
    if (!projectId) return 0;
    const matched = getLocalProject(projectId);
    if (!matched) return 0;
    for (const f of files) {
        const content = await readAsDataURL(f);
        projectsState.addFile(projectId, {
            name: f.name,
            size: `${(f.size / (1024 * 1024)).toFixed(1)} MB`,
            type: f.name.split('.').pop()?.toUpperCase() || "DOC",
            uploadedAt: new Date().toISOString().split('T')[0],
            content: content || undefined,
        });
        projectsState.addActivity(
            projectId,
            "Dokumen Baru Diunggah",
            t('procurement.docUploadedNamed', { name: f.name }),
            "User",
            "success"
        );
    }
    await saveLocalExtras(projectId);
    return files.length;
}

export async function deleteFileLocal(projectId: string | null, fileName: string): Promise<boolean> {
    if (!projectId) return false;
    const matched = getLocalProject(projectId);
    if (!matched) return false;
    matched.files = (matched.files || []).filter((f) => f.name !== fileName);
    projectsState.projects = [...projectsState.projects];
    projectsState.addActivity(
        projectId,
        t('procurement.docDeleted'),
        t('procurement.docDeletedNamed', { name: fileName }),
        "User",
        "warning"
    );
    await saveLocalExtras(projectId);
    return true;
}
