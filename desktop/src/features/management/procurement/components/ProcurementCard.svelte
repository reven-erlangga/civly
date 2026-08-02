<script lang="ts">
    import type { Project } from "../../../../lib/stores/projects.svelte";
    import { t } from "$lib/utils/i18n";

    let { project, onOpen = (_p: Project) => {}, onContextMenu = (_e: MouseEvent, _p: Project) => {}, onTogglePin = (_p: Project, _e: MouseEvent) => {} } = $props<{
        project: Project;
        onOpen?: (p: Project) => void;
        onContextMenu?: (e: MouseEvent, p: Project) => void;
        onTogglePin?: (p: Project, e: MouseEvent) => void;
    }>();

    function progress(p: Project) {
        if (!p.tasks.length) return 0;
        return Math.round((p.tasks.filter((t) => t.completed).length / p.tasks.length) * 100);
    }

    function statusColor(s: string) {
        const map: Record<string, string> = { "In Progress": "var(--accent)", Planning: "#ff9500", Completed: "#34c759", "On Hold": "#ff3b30" };
        return map[s] || "var(--text-dim)";
    }

    function priorityColor(p: string) {
        const map: Record<string, string> = { High: "#ff3b30", Medium: "#ff9500", Low: "#34c759" };
        return map[p] || "var(--text-dim)";
    }
</script>

<button
    class="glass-card p-4 rounded-[16px] flex flex-col gap-3 text-left cursor-pointer transition-all hover:-translate-y-[2px] hover:shadow-[0_14px_30px_rgba(0,0,0,0.06)]"
    onclick={() => onOpen(project)}
    oncontextmenu={(e) => onContextMenu(e, project)}
>
    <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
            <div class="text-[14px] font-extrabold text-(--text-main) leading-tight truncate">{project.name}</div>
            <div class="text-[11px] font-bold text-(--text-dim) mt-1">{project.company}</div>
        </div>
        <div class="flex gap-1.5 shrink-0">
            <span class="px-2 py-[3px] rounded-[6px] text-[10px] font-extrabold uppercase" style="background: {statusColor(project.status)}20; color: {statusColor(project.status)}; border: 1px solid {statusColor(project.status)}30">{project.status}</span>
            <span class="px-2 py-[3px] rounded-[6px] text-[10px] font-extrabold uppercase" style="background: {priorityColor(project.priority)}20; color: {priorityColor(project.priority)}; border: 1px solid {priorityColor(project.priority)}30">{project.priority}</span>
        </div>
    </div>

    <div class="flex flex-col gap-1">
        <div class="flex items-center justify-between text-[11px]">
            <span class="text-(--text-dim) font-bold">{t('backup.totalSnapshots')}</span>
            <span class="text-(--text-main) font-extrabold">{progress(project)}%</span>
        </div>
        <div class="w-full h-[6px] rounded-full bg-(--bg-card) overflow-hidden">
            <div class="h-full rounded-full transition-all" style="width: {progress(project)}%; background: var(--accent);"></div>
        </div>
    </div>

    <div class="flex items-center justify-between text-[11px] text-(--text-dim) font-bold">
        <span>Tenggat: {project.dueDate}</span>
        <span>{project.tasks.filter((t: any) => t.completed).length}/{project.tasks.length} tugas</span>
    </div>
</button>
