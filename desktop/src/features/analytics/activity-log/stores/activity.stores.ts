import { derived, writable } from "svelte/store";
import { t } from "$lib/utils/i18n";
import type { Activity, ActivityState } from "../types/activity.type";
import { fetchActivities } from "../services/activity-repository.service";
import { uiState } from "$lib/stores/ui/ui.svelte";
import { resolveServerUrl } from "@shared/utils/server-url.util";
import { FormStatus } from "@shared/type/response.type";

const initialState: ActivityState = {
    activities: [],
    selectedActivity: null,
    searchQuery: "",
    showModal: false,
    showDetailModal: false,
    meta: {
        loading: false,
        message: "",
        status: FormStatus.idle,
    },
};

let instance: ReturnType<typeof createActivityStoreInternal> | null = null;

function createActivityStoreInternal() {
    const state = writable<ActivityState>({ ...initialState });

    const activities = derived(state, ($state) => $state.activities);
    const selectedActivity = derived(state, ($state) => $state.selectedActivity);
    const searchQuery = derived(state, ($state) => $state.searchQuery);
    const isLoading = derived(state, ($state) => $state.meta.loading);
    const status = derived(state, ($state) => $state.meta.status);
    const message = derived(state, ($state) => $state.meta.message);

    const filteredActivities = derived(
        [activities, searchQuery],
        ([$activities, $searchQuery]) => {
            const query = $searchQuery.trim().toLowerCase();
            if (!query) return $activities;
            return $activities.filter(
                (a) =>
                    a.description.toLowerCase().includes(query) ||
                    a.entityType.toLowerCase().includes(query) ||
                    a.action.toLowerCase().includes(query),
            );
        },
    );

    function setSearchQuery(query: string) {
        state.update((curr) => ({ ...curr, searchQuery: query }));
    }

    async function loadActivities() {
        state.update((curr) => ({
            ...curr,
            meta: { ...curr.meta, loading: true, status: FormStatus.loading },
        }));
        try {
            const serverUrl = resolveServerUrl();
            const data = await fetchActivities(serverUrl);
            state.update((curr) => ({
                ...curr,
                activities: data,
                meta: { loading: false, status: FormStatus.success, message: "" },
            }));
        } catch (error: any) {
            state.update((curr) => ({
                ...curr,
                meta: {
                    loading: false,
                    status: FormStatus.error,
                    message: error.message || t('activity.loadFailed'),
                },
            }));
        }
    }

    function addActivity(activity: Activity) {
        state.update((curr) => ({
            ...curr,
            activities: [activity, ...curr.activities],
        }));
    }

    return {
        state,
        activities,
        selectedActivity,
        searchQuery,
        isLoading,
        status,
        message,
        filteredActivities,
        setSearchQuery,
        loadActivities,
        addActivity,
    };
}

export function createActivityStore() {
    return (instance ??= createActivityStoreInternal());
}

/** @internal Test helper to reset the singleton instance between tests. */
export function _resetTestInstance(): void {
    instance = null;
}
