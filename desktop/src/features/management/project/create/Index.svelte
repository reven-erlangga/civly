<script lang="ts">
    import ProjectModal from "$lib/components/molecules/ProjectModal.svelte";
    import type { CreateProjectInput, UpdateProjectInput } from "../shared/types/project.type";

    let { open = $bindable(false), onSave } = $props<{
        open?: boolean;
        onSave: (input: CreateProjectInput | UpdateProjectInput) => Promise<void>;
    }>();
</script>

<ProjectModal bind:open={open} {onSave} />
