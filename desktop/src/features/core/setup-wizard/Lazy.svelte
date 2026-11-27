<script lang="ts">
    import type { Component } from "svelte";
    import { setupWizardStore } from "./stores/setup-wizard.stores";

    const { visible } = setupWizardStore;

    let { onFinish = () => {} }: { onFinish?: () => void } = $props();

    let Wizard = $state<Component<any> | null>(null);

    // The wizard is only needed on first run or when re-opened from
    // Preferences; keep its chunk out of the startup bundle.
    $effect(() => {
        if (!$visible || Wizard) return;
        void import("./Index.svelte")
            .then((module) => {
                Wizard = module.default;
            })
            .catch((error) => {
                console.error("Failed to load setup wizard:", error);
            });
    });
</script>

{#if Wizard}
    <Wizard {onFinish} />
{/if}
