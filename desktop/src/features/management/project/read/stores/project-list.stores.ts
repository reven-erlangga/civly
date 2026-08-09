import { writable, derived } from "svelte/store";
import { colors } from "$lib/guidelines";
import type { Project, ProjectDocument, CreateProjectInput, UpdateProjectInput } from "../../shared/types/project.type";
import { fetchProjects, fetchProjectDocuments } from "../../shared/services/project.service";
import { uiState } from "../../../../../lib/stores/ui.svelte";

interface ProjectListState {
    projects: Project[];
    loading: boolean;
    searchQuery: string;
    selectedProject: Project | null;
    documents: ProjectDocument[];
    docsLoading: boolean;
    showFormModal: boolean;
    editingProject: Project | null;
}

const initialState: ProjectListState = {
    projects: [],
    loading: false,
    searchQuery: "",
    selectedProject: null,
    documents: [],
    docsLoading: false,
    showFormModal: false,
    editingProject: null,
};

function createProjectListStore() {
    const { subscribe, set, update } = writable<ProjectListState>(initialState);

    // Short idempotency window: if the splash screen preloaded the list moments
    // ago, don't immediately re-fetch when the dashboard/page mounts. A manual
    // refresh (or any load later than this window) still fetches fresh data.
    let lastLoadedAt = 0;
    const IDEMPOTENCY_WINDOW_MS = 5000;

    return {
        subscribe,
        set,
        update,

        async loadProjects() {
            const now = Date.now();
            if (now - lastLoadedAt < IDEMPOTENCY_WINDOW_MS) return;
            lastLoadedAt = now;
            update((s) => ({ ...s, loading: true }));
            const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
            const projects = await fetchProjects(serverUrl);
            update((s) => ({ ...s, projects, loading: false }));
        },

        async loadDocs(projectId: string) {
            update((s) => ({ ...s, docsLoading: true }));
            const serverUrl = uiState.serverUrl || "http://127.0.0.1:8080/graphql";
            const documents = await fetchProjectDocuments(serverUrl, projectId);
            update((s) => ({ ...s, documents, docsLoading: false }));
        },

        setSearchQuery(query: string) {
            update((s) => ({ ...s, searchQuery: query }));
        },

        selectProject(project: Project | null) {
            update((s) => ({ ...s, selectedProject: project }));
            if (project) this.loadDocs(project.id);
        },

        openCreate() {
            update((s) => ({ ...s, editingProject: null, showFormModal: true }));
        },

        openEdit(project: Project) {
            update((s) => ({ ...s, editingProject: project, showFormModal: true }));
        },

        closeForm() {
            update((s) => ({ ...s, showFormModal: false, editingProject: null }));
        },

        reset() {
            set(initialState);
        },
    };
}

export const projectListStore = createProjectListStore();

// Utility functions (pure, no store dependency)
export function statusColor(status: string): string {
    switch (status) {
        case 'draft': return 'var(--text-dim)';
        case 'active': return colors.accentBright;
        case 'completed': return colors.success;
        case 'cancelled': return colors.danger;
        default: return 'var(--text-dim)';
    }
}

export function priorityColor(priority: string): string {
    switch (priority) {
        case 'high': return colors.danger;
        case 'medium': return colors.warning;
        case 'low': return colors.success;
        default: return 'var(--text-dim)';
    }
}

export function formatBudget(b: number): string {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(b);
}

export const filteredProjects = derived(
    projectListStore,
    ($store) =>
        $store.searchQuery.trim()
            ? $store.projects.filter((p: Project) =>
                p.name.toLowerCase().includes($store.searchQuery.toLowerCase()) ||
                p.code.toLowerCase().includes($store.searchQuery.toLowerCase())
              )
            : $store.projects
);
