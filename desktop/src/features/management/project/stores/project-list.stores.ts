import { writable, derived } from "svelte/store";
import type { Project, ProjectDocument, CreateProjectInput, UpdateProjectInput } from "../types/project.type";
import { fetchProjects, deleteProject, fetchProjectDocuments, createProject, updateProject } from "../services/project.service";
import { uiState } from "../../../../lib/stores/ui.svelte";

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

    return {
        subscribe,
        set,
        update,

        async loadProjects() {
            update((s) => ({ ...s, loading: true }));
            const serverUrl = uiState.serverUrl || "http://127.0.0.1:8000/graphql";
            const projects = await fetchProjects(serverUrl);
            update((s) => ({ ...s, projects, loading: false }));
        },

        async loadDocs(projectId: string) {
            update((s) => ({ ...s, docsLoading: true }));
            const serverUrl = uiState.serverUrl || "http://127.0.0.1:8000/graphql";
            const documents = await fetchProjectDocuments(serverUrl, projectId);
            update((s) => ({ ...s, documents, docsLoading: false }));
        },

        async handleDelete(id: string) {
            const serverUrl = uiState.serverUrl || "http://127.0.0.1:8000/graphql";
            await deleteProject(serverUrl, id);
            update((s) => ({
                ...s,
                selectedProject: s.selectedProject?.id === id ? null : s.selectedProject,
            }));
            await this.loadProjects();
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
        case 'active': return '#0a84ff';
        case 'completed': return '#32d74b';
        case 'cancelled': return '#ff453a';
        default: return 'var(--text-dim)';
    }
}

export function priorityColor(priority: string): string {
    switch (priority) {
        case 'high': return '#ff453a';
        case 'medium': return '#ff9f0a';
        case 'low': return '#32d74b';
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
