import { derived, writable } from "svelte/store";
import type { Banner } from "../../shared/types/banner.type";
import { fetchActiveBanners, subscribeBannersStream } from "../../shared/services/banner-repository.service";
import {
    createStackControlStore,
    getVisibleStackItems,
    type StackItem
} from "./stack-control.stores";

type BannerStoreState = {
    banners: Banner[];
    loading: boolean;
    errorMessage: string | null;
};

const initialState: BannerStoreState = {
    banners: [],
    loading: false,
    errorMessage: null
};

let instance: ReturnType<typeof createBannerStoreInternal> | null = null;

function createBannerStoreInternal() {
    const state = writable<BannerStoreState>(initialState);
    const stackControl = createStackControlStore();

    const banners = derived(state, ($state) => $state.banners);
    const loading = derived(state, ($state) => $state.loading);
    const errorMessage = derived(state, ($state) => $state.errorMessage);
    const showDetail = derived(stackControl.state, ($stackControl) => $stackControl.showDetail);
    const visibleStackBanners = derived([state, stackControl.state], ([$state, $stackControl]): StackItem<Banner>[] =>
        getVisibleStackItems($state.banners, $stackControl, 3)
    );
    const selectedBanner = derived([state, stackControl.state], ([$state, $stackControl]) => {
        if ($state.banners.length === 0 || $stackControl.selectedIndex === null) return null;
        return $state.banners[$stackControl.selectedIndex] ?? null;
    });

    let requestId = 0;
    let unsubscribeStream: (() => void) | null = null;

    function setBanners(nextBanners: Banner[]) {
        state.update((current) => ({
            ...current,
            banners: nextBanners
        }));
        stackControl.syncItemCount(nextBanners.length);
    }

    function upsertStreamBanner(streamedBanner: Banner) {
        state.update((current) => {
            const index = current.banners.findIndex((b) => b.id === streamedBanner.id);
            let updated: Banner[];
            if (index === -1) {
                if (streamedBanner.isActive) {
                    updated = [streamedBanner, ...current.banners];
                } else {
                    updated = current.banners;
                }
            } else {
                if (streamedBanner.isActive) {
                    updated = [...current.banners];
                    updated[index] = streamedBanner;
                } else {
                    updated = current.banners.filter((b) => b.id !== streamedBanner.id);
                }
            }
            stackControl.syncItemCount(updated.length);
            return { ...current, banners: updated };
        });
    }

    async function load(serverUrl: string) {
        const trimmedUrl = serverUrl.trim();
        const currentRequestId = ++requestId;

        if (unsubscribeStream) {
            unsubscribeStream();
            unsubscribeStream = null;
        }

        if (!trimmedUrl) {
            state.set(initialState);
            stackControl.syncItemCount(0);
            return;
        }

        state.update((current) => ({
            ...current,
            loading: true,
            errorMessage: null
        }));

        try {
            const cachedBanners = await fetchActiveBanners(trimmedUrl, "cache-first");
            if (currentRequestId !== requestId) return;

            setBanners(cachedBanners);
            state.update((current) => ({
                ...current,
                loading: false,
                errorMessage: null
            }));

            const freshBanners = await fetchActiveBanners(trimmedUrl, "network-only");
            if (currentRequestId !== requestId) return;

            setBanners(freshBanners);
            state.update((current) => ({
                ...current,
                loading: false,
                errorMessage: null
            }));

            // Setup streaming subscription for real-time banner updates
            unsubscribeStream = await subscribeBannersStream(trimmedUrl, (banner) => {
                upsertStreamBanner(banner);
            });
        } catch (error) {
            if (currentRequestId !== requestId) return;

            state.update((current) => ({
                ...current,
                banners: [],
                loading: false,
                errorMessage: error instanceof Error ? error.message : String(error)
            }));
            stackControl.syncItemCount(0);
        }
    }

    function openBannerDetail(index: number) {
        stackControl.openDetail(index);
    }

    function closeBannerDetail() {
        stackControl.closeDetail();
    }

    function destroy() {
        if (unsubscribeStream) {
            unsubscribeStream();
            unsubscribeStream = null;
        }
    }

    return {
        state,
        banners,
        loading,
        errorMessage,
        showDetail,
        visibleStackBanners,
        selectedBanner,
        load,
        setBanners,
        upsertStreamBanner,
        startRotation: stackControl.startRotation,
        setHovered: stackControl.setHovered,
        openBannerDetail,
        closeBannerDetail,
        handleWheel: stackControl.handleWheel,
        destroy
    };
}

export function createBannerStore() {
    return (instance ??= createBannerStoreInternal());
}

/** @internal Test helper to reset the singleton instance between tests. */
export function _resetTestInstance(): void {
    instance = null;
}
