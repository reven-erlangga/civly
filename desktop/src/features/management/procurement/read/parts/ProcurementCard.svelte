<script lang="ts">
    import Card from "$lib/components/atoms/Card.svelte";
    import { colors } from "$lib/guidelines";
    import type { Procurement } from "../../shared/types/procurement.type";

    let {
        project,
        onOpen = () => {},
        onContextMenu = () => {},
    }: {
        project: Procurement;
        onOpen?: (p: Procurement) => void;
        onContextMenu?: (e: MouseEvent, p: Procurement) => void;
    } = $props();

    function getStatusColor(status: string) {
        const map: Record<string, string> = {
            Draft: colors.textDim,
            Active: colors.accentBright,
            Completed: colors.success,
            Cancelled: colors.danger,
        };
        return map[status] || colors.textDim;
    }

    function getPriorityColor(priority: string) {
        const map: Record<string, string> = {
            High: colors.danger,
            Medium: colors.warning,
            Low: colors.success,
        };
        return map[priority] || colors.textDim;
    }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
    class="cursor-pointer"
    role="button"
    tabindex="0"
    onclick={() => onOpen(project)}
    onkeydown={(e) => e.key === "Enter" && onOpen(project)}
    oncontextmenu={(e) => onContextMenu(e, project)}
>
    <Card class="h-full">
        {#snippet children()}
            <div class="flex flex-col gap-3.5">
                <div class="flex flex-col gap-1.5">
                    <div class="flex items-center gap-2">
                        <span
                            class="text-[calc(10px*var(--text-scale))] font-extrabold uppercase rounded-md px-2 py-0.5"
                            style="background: {getStatusColor(project.status)}20; color: {getStatusColor(project.status)}"
                            >{project.status}</span
                        >
                        <span
                            class="text-[calc(10px*var(--text-scale))] font-extrabold uppercase rounded-md px-2 py-0.5"
                            style="background: {getPriorityColor(project.priority)}20; color: {getPriorityColor(project.priority)}"
                            >{project.priority}</span
                        >
                    </div>
                    <h3 class="text-[calc(14px*var(--text-scale))] font-extrabold text-(--text-main) m-0 leading-tight">
                        {project.name}
                    </h3>
                    <p class="text-[calc(12px*var(--text-scale))] font-semibold text-(--text-dim) m-0 line-clamp-2">
                        {project.description || "-"}
                    </p>
                </div>
                <div class="flex items-center justify-between text-[calc(11px*var(--text-scale))] font-bold text-(--text-dim)">
                    <span class="truncate">{project.client?.name || "-"}</span>
                    <span class="shrink-0">{project.deadline || "-"}</span>
                </div>
                <div class="flex items-center gap-2 justify-between pt-2 border-t border-(--glass-border)">
                    <span class="text-[calc(11px*var(--text-scale))] font-bold text-(--text-dim)">{project.code}</span>
                    <span class="text-[calc(11px*var(--text-scale))] font-extrabold text-(--text-muted)">{project.currency || "IDR"} {Number(project.budget || 0).toLocaleString("id-ID")}</span>
                </div>
            </div>
        {/snippet}
    </Card>
</div>
