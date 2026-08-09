import { uiState } from "$lib/stores/ui.svelte";
import { companiesState } from "$lib/stores/companies.svelte";
import { createProcurementFetchStore } from "../../../../management/procurement/read/stores/procurement-fetch.stores";
import { projectListStore } from "../../../../management/project/read/stores/project-list.stores";

export interface BootstrapTask {
    id: string;
    label: string;
    weight: number;
    run: () => Promise<void>;
}

export interface BootstrapProgress {
    percent: number;
    label: string;
}

/**
 * Safety ceiling: even if a task hangs (e.g. a dead backend), the splash is
 * never allowed to block the app longer than this. The app is offline-first,
 * so backend work is optional and must never gate startup.
 */
const SAFETY_TIMEOUT_MS = 4000;

/**
 * Minimal display floor so the splash never flashes by too fast when all the
 * real work resolves from cache/SQLite in a few milliseconds.
 */
const MIN_DISPLAY_MS = 900;

function canUseBackend(): boolean {
    if (typeof navigator === "undefined" || !navigator.onLine) return false;
    return Boolean(uiState.serverUrl?.trim());
}

/**
 * Build the real init tasks for the splash screen.
 *
 * The default is purely LOCAL (offline-first): load the SQLite-backed stores
 * so the dashboard renders instantly from local data. Network tasks (projects
 * sync) are only appended when the client is online AND a backend is
 * configured — so a client that chose not to renew hosting still boots fast
 * and never blocks on a dead server.
 */
export function buildBootstrapTasks(): BootstrapTask[] {
    const tasks: BootstrapTask[] = [
        {
            id: "local-companies",
            label: "Memuat data perusahaan lokal...",
            weight: 30,
            run: () => companiesState.load(),
        },
        {
            id: "local-procurement",
            label: "Memuat data pengadaan lokal...",
            weight: 40,
            run: () => createProcurementFetchStore().loadAll(),
        },
    ];

    // Network work is strictly optional (online + configured backend).
    if (canUseBackend()) {
        tasks.push({
            id: "remote-projects",
            label: "Menyinkronkan data proyek...",
            weight: 30,
            run: () => projectListStore.loadProjects(),
        });
    }

    return tasks;
}

/**
 * Run the bootstrap tasks and drive a real progress bar.
 *
 * Each task resolves (success or failure) to advance the progress by its
 * weight; the status label reflects the task that just finished. A safety
 * timer guarantees completion even if a network task hangs, and a minimum
 * display floor keeps the splash from flashing by too fast on a warm cache.
 */
export function runBootstrap(
    onProgress: (p: BootstrapProgress) => void,
    onComplete: () => void,
): void {
    const tasks = buildBootstrapTasks();
    const totalWeight = tasks.reduce((sum, t) => sum + t.weight, 0) || 1;

    let doneWeight = 0;
    let finished = false;

    const startedAt = Date.now();

    const finish = () => {
        if (finished) return;
        finished = true;
        clearTimeout(safetyTimer);
        onProgress({ percent: 100, label: "Selamat datang di Civly!" });
        onComplete();
    };

    const report = (label: string) => {
        if (finished) return;
        const percent = Math.min(100, Math.round((doneWeight / totalWeight) * 100));
        onProgress({ percent, label });
    };

    const safetyTimer = setTimeout(() => {
        // Force-finish; real work still resolves in the background harmlessly.
        finish();
    }, SAFETY_TIMEOUT_MS);

    const runs = tasks.map((task) =>
        Promise.resolve()
            .then(() => task.run())
            .catch(() => {
                // Non-blocking by design: offline-first, errors never block boot.
            })
            .then(() => {
                if (finished) return;
                doneWeight += task.weight;
                report(task.label);
            }),
    );

    Promise.allSettled(runs).then(() => {
        const elapsed = Date.now() - startedAt;
        const remaining = Math.max(0, MIN_DISPLAY_MS - elapsed);
        setTimeout(finish, remaining);
    });
}
