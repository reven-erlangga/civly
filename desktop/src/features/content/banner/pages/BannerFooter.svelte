<script lang="ts">
    import { onMount, onDestroy } from "svelte";
    import { uiState } from "$lib/stores/ui.svelte";
    import BannerDetailModalPage from "./BannerDetailModalPage.svelte";
    import BannerStack from "../components/BannerStack.svelte";
    import { createBannerStore } from "../stores/banner.stores";

    const bannerStore = createBannerStore();
    const { banners, showDetail, selectedBanner, visibleStackBanners } = bannerStore;

    $effect(() => {
        void bannerStore.load(uiState.serverUrl);
    });

    onMount(() => bannerStore.startRotation());

    onDestroy(() => {
        bannerStore.destroy();
    });
</script>

<BannerDetailModalPage
    open={$showDetail}
    banner={$selectedBanner}
    onClose={bannerStore.closeBannerDetail}
/>

{#if $banners.length > 0}
    <BannerStack
        stackItems={$visibleStackBanners}
        onOpen={bannerStore.openBannerDetail}
        onHoverChange={bannerStore.setHovered}
        onWheel={bannerStore.handleWheel}
    />
{/if}
