export interface Project {
    id: string;
    code: string;
    name: string;
    description?: string | null;
    budget: number;
    deadline?: string | null;
    status: string;
    priority: string;
    serviceProvider?: string | null;
    officerId?: string | null;
    clientId?: string | null;
    procurementTypeId?: string | null;
    notes?: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface ProjectDocument {
    id: string;
    projectId: string;
    identity?: string | null;
    url: string;
    fileName?: string | null;
    fileSize?: number | null;
    mimeType?: string | null;
    createdAt?: string | null;
}

export interface CreateProjectInput {
    name: string;
    description?: string | null;
    budget: number;
    deadline?: string | null;
    status?: string | null;
    priority?: string | null;
    serviceProvider?: string | null;
    officerId?: string | null;
    clientId?: string | null;
    notes?: string | null;
}

export interface UpdateProjectInput {
    name?: string | null;
    description?: string | null | undefined;
    budget?: number | null;
    deadline?: string | null | undefined;
    status?: string | null;
    priority?: string | null;
    serviceProvider?: string | null | undefined;
    notes?: string | null | undefined;
}

export interface AddProjectDocumentInput {
    identity?: string | null;
    url: string;
    fileName?: string | null;
    fileSize?: number | null;
    mimeType?: string | null;
}
