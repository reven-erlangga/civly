<script lang="ts">
    import { setupWizardStore } from "./stores/setup-wizard.stores";
    import SetupWizard from "./parts/SetupWizard.svelte";

    const { visible } = setupWizardStore;

    /**
     * Called once the user finishes the wizard. The boot sequence in
     * `routes/+layout.svelte` uses it to reveal the main shell, so the wizard
     * is never shown on top of an already-visible dashboard.
     */
    let { onFinish = () => {} }: { onFinish?: () => void } = $props();
</script>

{#if $visible}
    <SetupWizard {onFinish} />
{/if}