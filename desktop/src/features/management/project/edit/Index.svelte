<script lang="ts">
    import ProjectModal from "$lib/components/molecules/ProjectModal.svelte";
    import type { Project, CreateProjectInput, UpdateProjectInput } from "../shared/types/project.type";

    let { open = $bindable(false), project = null, onSave } = $props<{
        open?: boolean;
        project?: Project | null;
        onSave: (input: CreateProjectInput | UpdateProjectInput) => Promise<void>;
    }>();
</script>

<ProjectModal bind:open={open} {project} {onSave} />
