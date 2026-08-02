<script lang="ts">
    import SplashScreenPage from "./pages/SplashScreenPage.svelte";

    let { onComplete } = $props<{ onComplete: () => void }>();
</script>

<SplashScreenPage {onComplete} />
