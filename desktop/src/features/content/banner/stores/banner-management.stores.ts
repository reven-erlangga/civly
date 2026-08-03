import { derived, writable } from "svelte/store";
import type { Banner } from "../types/banner.type";
import {
    fetchAllBanners,
    createBanner,
    updateBanner,
    deleteBanner,
    toggleBannerActive,
} from "../services/banner-admin.service";
import { uiState } from "$lib/stores/ui.svelte";
import { FormStatus } from "@shared/type/response.type";
import type { CreateBannerInput, UpdateBannerInput } from "../types/banner.type";

type BannerManagementState = {
    banners: Banner[];
    selectedBanner: Banner | null;
    searchQuery: string;
    statusFilter: "all" | "active" | "inactive";
    showModal: boolean;
    showConfirmDelete: boolean;
    meta: {
        loading: boolean;
        message: string;
        status: FormStatus;
    };
};

const initialState: BannerManagementState = {
    banners: [],
    selectedBanner: null,
    searchQuery: "",
    statusFilter: "all",
    showModal: false,
    showConfirmDelete: false,
    meta: { loading: false, message: "", status: FormStatus.idle },
};

let instance: ReturnType<typeof createBannerManagementStoreInternal> | null = null;

function createBannerManagementStoreInternal() {
    const state = writable<BannerManagementState>({ ...initialState });

    const banners = derived(state, ($s) => $s.banners);
    const selectedBanner = derived(state, ($s) => $s.selectedBanner);
    const searchQuery = derived(state, ($s) => $s.searchQuery);
    const statusFilter = derived(state, ($s) => $s.statusFilter);
    const showModal = derived(state, ($s) => $s.showModal);
    const showConfirmDelete = derived(state, ($s) => $s.showConfirmDelete);
    const isLoading = derived(state, ($s) => $s.meta.loading);
    const status = derived(state, ($s) => $s.meta.status);
    const message = derived(state, ($s) => $s.meta.message);

    const filteredBanners = derived(
        [banners, searchQuery, statusFilter],
        ([$banners, $searchQuery, $statusFilter]) => {
            const q = $searchQuery.trim().toLowerCase();
            return $banners.filter((b) => {
                const matchesSearch =
                    !q ||
                    b.title.toLowerCase().includes(q) ||
                    b.content.toLowerCase().includes(q);
                const matchesStatus =
                    $statusFilter === "all" ||
                    ($statusFilter === "active" && b.isActive) ||
                    ($statusFilter === "inactive" && !b.isActive);
                return matchesSearch && matchesStatus;
            });
        },
    );

    function setSearchQuery(query: string) {
        state.update((curr) => ({ ...curr, searchQuery: query }));
    }

    function setStatusFilter(filter: "all" | "active" | "inactive") {
        state.update((curr) => ({ ...curr, statusFilter: filter }));
    }

    function openModal(banner?: Banner) {
        state.update((curr) => ({
            ...curr,
            selectedBanner: banner || null,
            showModal: true,
        }));
    }

    function closeModal() {
        state.update((curr) => ({
            ...curr,
            selectedBanner: null,
            showModal: false,
        }));
    }

    function openConfirmDelete(banner: Banner) {
        state.update((curr) => ({
            ...curr,
            selectedBanner: banner,
            showConfirmDelete: true,
        }));
    }

    function closeConfirmDelete() {
        state.update((curr) => ({
            ...curr,
            selectedBanner: null,
            showConfirmDelete: false,
        }));
    }

    function setAlert(status: FormStatus, message: string) {
        state.update((curr) => ({
            ...curr,
            meta: { ...curr.meta, status, message },
        }));
    }

    function dismissAlert() {
        setAlert(FormStatus.idle, "");
    }

    async function loadBanners() {
        const serverUrl = uiState.serverUrl || "http://127.0.0.1:8000/graphql";
        state.update((curr) => ({
            ...curr,
            meta: { ...curr.meta, loading: true, status: FormStatus.loading },
        }));
        try {
            const list = await fetchAllBanners(serverUrl);
            state.update((curr) => ({
                ...curr,
                banners: list,
                meta: { loading: false, status: FormStatus.success, message: "" },
            }));
        } catch (error: any) {
            state.update((curr) => ({
                ...curr,
                meta: {
                    loading: false,
                    status: FormStatus.error,
                    message: error.message || "Gagal memuat daftar banner.",
                },
            }));
        }
    }

    async function addBanner(input: CreateBannerInput): Promise<boolean> {
        const serverUrl = uiState.serverUrl || "http://127.0.0.1:8000/graphql";
        setAlert(FormStatus.loading, "Menyimpan banner...");
        try {
            const created = await createBanner(serverUrl, input);
            state.update((curr) => ({
                ...curr,
                banners: [created, ...curr.banners],
                showModal: false,
                meta: {
                    loading: false,
                    status: FormStatus.success,
                    message: "Banner berhasil dibuat!",
                },
            }));
            return true;
        } catch (error: any) {
            setAlert(FormStatus.error, error.message || "Gagal membuat banner.");
            return false;
        }
    }

    async function updateBannerItem(id: string, input: UpdateBannerInput): Promise<boolean> {
        const serverUrl = uiState.serverUrl || "http://127.0.0.1:8000/graphql";
        setAlert(FormStatus.loading, "Memperbarui banner...");
        try {
            const updated = await updateBanner(serverUrl, id, input);
            state.update((curr) => ({
                ...curr,
                banners: curr.banners.map((b) => (b.id === id ? updated : b)),
                showModal: false,
                meta: {
                    loading: false,
                    status: FormStatus.success,
                    message: "Banner berhasil diperbarui!",
                },
            }));
            return true;
        } catch (error: any) {
            setAlert(FormStatus.error, error.message || "Gagal memperbarui banner.");
            return false;
        }
    }

    async function toggleActive(id: string, isActive: boolean): Promise<void> {
        const serverUrl = uiState.serverUrl || "http://127.0.0.1:8000/graphql";
        try {
            const updated = await toggleBannerActive(serverUrl, id, isActive);
            state.update((curr) => ({
                ...curr,
                banners: curr.banners.map((b) => (b.id === id ? updated : b)),
            }));
        } catch (error: any) {
            setAlert(FormStatus.error, error.message || "Gagal mengubah status banner.");
        }
    }

    async function removeBanner(id: string): Promise<boolean> {
        const serverUrl = uiState.serverUrl || "http://127.0.0.1:8000/graphql";
        try {
            const deleted = await deleteBanner(serverUrl, id);
            if (deleted) {
                state.update((curr) => ({
                    ...curr,
                    banners: curr.banners.filter((b) => b.id !== id),
                    showConfirmDelete: false,
                    selectedBanner: null,
                }));
            }
            return deleted;
        } catch (error: any) {
            setAlert(FormStatus.error, error.message || "Gagal menghapus banner.");
            return false;
        }
    }

    return {
        state,
        banners,
        selectedBanner,
        searchQuery,
        statusFilter,
        showModal,
        showConfirmDelete,
        isLoading,
        status,
        message,
        filteredBanners,
        setSearchQuery,
        setStatusFilter,
        openModal,
        closeModal,
        openConfirmDelete,
        closeConfirmDelete,
        loadBanners,
        addBanner,
        updateBannerItem,
        toggleActive,
        removeBanner,
        dismissAlert,
    };
}

export function createBannerManagementStore() {
    return (instance ??= createBannerManagementStoreInternal());
}

/** @internal Test helper to reset the singleton instance between tests. */
export function _resetTestInstance(): void {
    instance = null;
}
