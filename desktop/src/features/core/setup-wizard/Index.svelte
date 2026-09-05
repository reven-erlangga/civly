<script lang="ts">
    import { setupWizardStore } from "./stores/setup-wizard.stores";
    import SetupWizard from "./parts/SetupWizard.svelte";

    const { visible } = setupWizardStore;
</script>

{#if $visible}
    <SetupWizard />
{/if}
