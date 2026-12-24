<script lang="ts">
    import { getLocaleTag } from "$lib/utils/i18n";
    import { Card } from "$lib/components/atoms";
    import { badges, colors, text } from "$lib/guidelines";
    import { companiesState } from "$lib/stores/companies/companies.svelte";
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

<div
    class="cursor-pointer perf-lazy-item"
    role="button"
    tabindex="0"
    onclick={() => onOpen(project)}
    onkeydown={(e) => (e.key === "Enter" || e.key === " ") && onOpen(project)}
    oncontextmenu={(e) => onContextMenu(e, project)}
>
    <Card class="h-full">
        {#snippet children()}
            <div class="flex flex-col gap-3.5">
                <div class="flex flex-col gap-1.5">
                    <div class="flex items-center gap-2">
                        <span
                            class={badges.dynamicPillCompact}
                            style="background: {getStatusColor(project.status)}20; color: {getStatusColor(project.status)}"
                            >{project.status}</span
                        >
                        <span
                            class={badges.dynamicPillCompact}
                            style="background: {getPriorityColor(project.priority)}20; color: {getPriorityColor(project.priority)}"
                            >{project.priority}</span
                        >
                    </div>
                    <h3 class="{text.bodyLarge} font-extrabold text-(--text-main) m-0 leading-tight">
                        {project.name}
                    </h3>
                    <p class="{text.caption} font-semibold m-0 line-clamp-2">
                        {project.description || "-"}
                    </p>
                </div>
                <div class="flex items-center justify-between {text.label}">
                    <span class="truncate">{project.company?.name || project.client?.name || companiesState.getCompanyName(project.companyId || project.clientId, "-")}</span>
                    <span class="shrink-0">{project.deadline || "-"}</span>
                </div>
                <div class="flex items-center gap-2 justify-between pt-2 border-t border-(--glass-border)">
                    <span class="{text.label}">{project.code}</span>
                    <span class="{text.badge} text-(--text-muted)">{project.currency || "IDR"} {Number(project.budget || 0).toLocaleString(getLocaleTag())}</span>
                </div>
            </div>
        {/snippet}
    </Card>
</div>
