export interface Activity {
    id: string;
    entityId: string;
    entityType: string;
    action: string;
    description: string;
    procurementId?: string | null;
    createdAt: string;
}

export interface ListActivitiesQueryData {
    allActivities: Activity[];
}

export interface ListActivitiesQueryVariables {
    limit?: number;
    offset?: number;
}

export interface ActivityFilterInput {
    action?: string | null;
    entityType?: string | null;
    createdAfter?: string | null;
    createdBefore?: string | null;
}

export interface ListActivitiesFilteredQueryData {
    allActivitiesFiltered: Activity[];
}

export interface ListActivitiesFilteredQueryVariables {
    filter: ActivityFilterInput;
    limit?: number;
    offset?: number;
}

export interface ActivitiesByEntityQueryData {
    activities: Activity[];
}

export interface ActivitiesByEntityQueryVariables {
    entityId: string;
    entityType: string;
}

export interface ActivitiesByProcurementQueryData {
    activitiesByProcurement: Activity[];
}

export interface ActivitiesByProcurementQueryVariables {
    procurementId: string;
}

export interface ActivityState {
    activities: Activity[];
    selectedActivity: Activity | null;
    searchQuery: string;
    showModal: boolean;
    showDetailModal: boolean;
    meta: {
        loading: boolean;
        message: string;
        status: 'idle' | 'loading' | 'success' | 'error';
    };
}
