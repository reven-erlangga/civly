<script lang="ts">
    import SplashScreenPage from "./parts/SplashScreenPage.svelte";

    let { onComplete } = $props<{ onComplete: () => void }>();
</script>

<SplashScreenPage {onComplete} />
