<script lang="ts">
    import TriggerBackupButton from "./parts/TriggerBackupButton.svelte";

    let {
        disabled = false,
        title,
    }: { disabled?: boolean; title?: string } = $props();
</script>

<TriggerBackupButton {disabled} {title} />
