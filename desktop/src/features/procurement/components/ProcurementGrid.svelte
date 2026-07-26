<script lang="ts">
    import ProcurementCard from "./ProcurementCard.svelte";
    import type { Project } from "../../../lib/stores/projects.svelte";

    let { projects = [] as Project[], onOpen = (_p: Project) => {}, onContextMenu = (_e: MouseEvent, _p: Project) => {}, onTogglePin = (_p: Project, _e: MouseEvent) => {} } = $props<{
        projects?: Project[];
        onOpen?: (p: Project) => void;
        onContextMenu?: (e: MouseEvent, p: Project) => void;
        onTogglePin?: (p: Project, e: MouseEvent) => void;
    }>();
</script>

<div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
    {#each projects as project (project.id)}
        <ProcurementCard {project} {onOpen} {onContextMenu} {onTogglePin} />
    {/each}
</div>
