import { writable, get } from 'svelte/store';
import { fetchActivitiesFiltered } from '../services/activity-repository.service';
import type { Activity } from '../types/activity.type';
import { parseDate } from '@utils/converter.util';
import { uiState } from '$lib/stores/ui.svelte';

export interface ExtendedActivity extends Activity {
  projectName: string;
  projectId: string;
  // Display fields derived from Activity for the UI
  displayTitle: string;
  displayDate: string;
  displayUser: string;
  displayType: string;
}

interface FilteredActivitiesState {
  loading: boolean;
  error: string | null;
  data: ExtendedActivity[];
}

export const filteredActivities = writable<FilteredActivitiesState>({
  loading: false,
  error: null,
  data: []
});

/**
 * Map an activity action (CREATE / UPDATE / DELETE / etc.) to a UI badge type.
 * Used both for server-side filtering and for the timeline dot color.
 */
export function actionToDisplayType(action: string): string {
  const a = (action || '').toUpperCase();
  if (a.includes('DELETE') || a.includes('REMOVE') || a.includes('REVOKE')) return 'error';
  if (a.includes('CREATE') || a.includes('ADD') || a.includes('ACTIVATE')) return 'success';
  if (a.includes('UPDATE') || a.includes('EDIT') || a.includes('CHANGE')) return 'info';
  return 'info';
}

export async function loadFilteredActivities(searchQuery: string, selectedType: string) {
  filteredActivities.update(s => ({ ...s, loading: true, error: null }));
  try {
    // Build the server-side filter from the selected UI tab.
    // "All" = no filter; otherwise map to an action/type filter.
    const filter = {
      action: selectedType && selectedType !== 'All'
        ? mapTypeToAction(selectedType)
        : undefined,
      entityType: undefined as string | undefined,
      createdAfter: undefined as string | undefined,
      createdBefore: undefined as string | undefined,
    };

    const serverUrl = uiState.serverUrl || '';
    const activities: Activity[] = serverUrl
      ? await fetchActivitiesFiltered(serverUrl, filter, 100, 0)
      : [];

    const extended: ExtendedActivity[] = activities.map(a => ({
      ...a,
      projectName: a.entityType,
      projectId: a.entityId,
      displayTitle: a.action,
      displayDate: a.createdAt,
      displayUser: '',
      displayType: actionToDisplayType(a.action),
    }));

    // Sort newest first
    extended.sort((a, b) => parseDate(b.displayDate) - parseDate(a.displayDate));

    const q = searchQuery.trim().toLowerCase();
    const filtered = extended.filter(a => {
      const matchesSearch =
        !q ||
        a.displayTitle.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.projectName.toLowerCase().includes(q);
      return matchesSearch;
    });
    filteredActivities.set({ loading: false, error: null, data: filtered });
  } catch (e) {
    filteredActivities.set({ loading: false, error: (e as Error).message, data: [] });
  }
}

/** Map a UI tab label to an action substring used by the backend filter. */
function mapTypeToAction(type: string): string | undefined {
  switch (type) {
    case 'Success': return 'CREATE';
    case 'Warning': return 'UPDATE';
    case 'Error': return 'DELETE';
    case 'Info': return undefined;
    default: return undefined;
  }
}

// Re-export get for any external callers that relied on it.
export { get };
