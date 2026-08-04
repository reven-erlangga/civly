import { getApolloClient } from "@shared/graphql/apollo-client.graphql";
import { formatGraphqlUrl, getDeviceHeaders, syncMutation, enqueueAndSync, registerSyncMutation } from "@shared/utils/sync.util";
import {
    LIST_PROJECTS_QUERY,
    GET_PROJECT_QUERY,
    CREATE_PROJECT_MUTATION,
    UPDATE_PROJECT_MUTATION,
    DELETE_PROJECT_MUTATION,
    PROJECT_DOCUMENTS_QUERY,
    ADD_PROJECT_DOCUMENT_MUTATION,
    DELETE_PROJECT_DOCUMENT_MUTATION,
} from "../graphql/project.graphql";
import type { Project, ProjectDocument, CreateProjectInput, UpdateProjectInput, AddProjectDocumentInput } from "../types/project.type";

// Register mutations for offline queue processing
registerSyncMutation("project", "create", CREATE_PROJECT_MUTATION);
registerSyncMutation("project", "update", UPDATE_PROJECT_MUTATION);
registerSyncMutation("project", "delete", DELETE_PROJECT_MUTATION);

export async function fetchProjects(serverUrl: string): Promise<Project[]> {
    if (!serverUrl) return [];
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);
    try {
        const result = await client.query<{ projects: Project[] }>({
            query: LIST_PROJECTS_QUERY,
            fetchPolicy: "network-only",
            context: { headers },
        });
        return result.data?.projects ?? [];
    } catch {
        return [];
    }
}

export async function fetchProject(serverUrl: string, id: string): Promise<Project | null> {
    if (!serverUrl) return null;
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);
    try {
        const result = await client.query<{ project: Project }>({
            query: GET_PROJECT_QUERY,
            variables: { id },
            fetchPolicy: "network-only",
            context: { headers },
        });
        return result.data?.project ?? null;
    } catch {
        return null;
    }
}

export async function createProject(serverUrl: string, input: CreateProjectInput): Promise<Project> {
    if (!serverUrl) throw new Error("Server URL required");
    const syncResult = await syncMutation<{ createProject: Project }>(
        CREATE_PROJECT_MUTATION,
        { input },
        "project",
        "create",
        serverUrl,
    );
    if (syncResult.data?.createProject) return syncResult.data.createProject;
    throw new Error(syncResult.error || "Failed to create project");
}

export async function updateProject(serverUrl: string, id: string, input: UpdateProjectInput): Promise<Project> {
    if (!serverUrl) throw new Error("Server URL required");
    const syncResult = await syncMutation<{ updateProject: Project }>(
        UPDATE_PROJECT_MUTATION,
        { id, input },
        "project",
        "update",
        serverUrl,
    );
    if (syncResult.data?.updateProject) return syncResult.data.updateProject;
    throw new Error(syncResult.error || "Failed to update project");
}

export async function deleteProject(serverUrl: string, id: string): Promise<boolean> {
    if (!serverUrl) return false;
    await enqueueAndSync("project", "delete", { id }, serverUrl);
    try {
        const endpoint = formatGraphqlUrl(serverUrl);
        const headers = await getDeviceHeaders();
        const client = getApolloClient(endpoint, headers);
        const result = await client.mutate<{ deleteProject: boolean }>({
            mutation: DELETE_PROJECT_MUTATION,
            variables: { id },
            context: { headers },
        });
        return result.data?.deleteProject ?? true;
    } catch {
        return true;
    }
}

export async function fetchProjectDocuments(serverUrl: string, projectId: string): Promise<ProjectDocument[]> {
    if (!serverUrl) return [];
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);
    try {
        const result = await client.query<{ projectDocuments: ProjectDocument[] }>({
            query: PROJECT_DOCUMENTS_QUERY,
            variables: { projectId },
            fetchPolicy: "network-only",
            context: { headers },
        });
        return result.data?.projectDocuments ?? [];
    } catch {
        return [];
    }
}

export async function addProjectDocument(serverUrl: string, projectId: string, input: AddProjectDocumentInput): Promise<ProjectDocument> {
    if (!serverUrl) throw new Error("Server URL required");
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);
    const result = await client.mutate<{ addProjectDocument: ProjectDocument }>({
        mutation: ADD_PROJECT_DOCUMENT_MUTATION,
        variables: { projectId, input },
        context: { headers },
    });
    if (result.data?.addProjectDocument) return result.data.addProjectDocument;
    throw new Error("Failed to add document");
}

export async function deleteProjectDocument(serverUrl: string, id: string): Promise<boolean> {
    if (!serverUrl) return false;
    const endpoint = formatGraphqlUrl(serverUrl);
    const headers = await getDeviceHeaders();
    const client = getApolloClient(endpoint, headers);
    try {
        await client.mutate({
            mutation: DELETE_PROJECT_DOCUMENT_MUTATION,
            variables: { id },
            context: { headers },
        });
    } catch { /* ignore */ }
    return true;
}
