import { writable, get } from 'svelte/store';
import { createActivityStore } from './activity.stores';
import type { Activity } from '../types/activity.type';
import { parseDate } from '@utils/converter.util';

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

export async function loadFilteredActivities(searchQuery: string, selectedType: string) {
  filteredActivities.update(s => ({ ...s, loading: true, error: null }));
  try {
    const store = createActivityStore();
    await store.loadActivities();

    const activities: ExtendedActivity[] = get(store.activities).map(a => ({
      ...a,
      projectName: a.entityType,
      projectId: a.entityId,
      displayTitle: a.action,
      displayDate: a.createdAt,
      displayUser: '',
      displayType: selectedType === 'All' ? 'info' : selectedType.toLowerCase(),
    }));

    // Sort newest first
    activities.sort((a, b) => parseDate(b.displayDate) - parseDate(a.displayDate));

    const filtered = activities.filter(a => {
      const matchesSearch =
        a.displayTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.projectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.displayUser.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesType = selectedType === 'All' || a.displayType === selectedType.toLowerCase();
      return matchesSearch && matchesType;
    });
    filteredActivities.set({ loading: false, error: null, data: filtered });
  } catch (e) {
    filteredActivities.set({ loading: false, error: (e as Error).message, data: [] });
  }
}
