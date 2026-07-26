import { writable } from 'svelte/store';
import type { Activity } from '$lib/stores/projects.svelte';
import { parseDate } from '@utils/converter.util';
import { projectsState } from '$lib/stores/projects.svelte';

export interface ExtendedActivity extends Activity {
  projectName: string;
  projectId: string;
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
    // Get projects store value (assuming it's a readable store)
    const { projects } = $state(projectsState);
    const list = projects.flatMap(p =>
      p.activities.map(a => ({
        ...a,
        projectName: p.name,
        projectId: p.id
      }))
    );
    // Sort newest first
    list.sort((a, b) => parseDate(b.date) - parseDate(a.date));

    const filtered = list.filter(a => {
      const matchesSearch =
        a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.projectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.user.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesType = selectedType === 'All' || a.type === selectedType.toLowerCase();
      return matchesSearch && matchesType;
    });
    filteredActivities.set({ loading: false, error: null, data: filtered });
  } catch (e) {
    filteredActivities.set({ loading: false, error: (e as Error).message, data: [] });
  }
}
