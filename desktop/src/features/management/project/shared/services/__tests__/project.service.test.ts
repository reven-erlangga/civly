import { describe, it, expect, vi, beforeEach } from "vitest";

// =============================================================================
// Hoisted mock refs (available before vi.mock factories execute)
// =============================================================================

const {
  mockGetApolloClient,
  mockFormatGraphqlUrl,
  mockGetDeviceHeaders,
  mockSyncMutation,
  mockEnqueueAndSync,
  mockClient,
  mockListProjectsQuery,
  mockGetProjectQuery,
  mockCreateProjectMutation,
  mockUpdateProjectMutation,
  mockDeleteProjectMutation,
  mockProjectDocumentsQuery,
  mockAddProjectDocumentMutation,
  mockDeleteProjectDocumentMutation,
} = vi.hoisted(() => {
  const client = {
    query: vi.fn(),
    mutate: vi.fn(),
  };

  return {
    mockGetApolloClient: vi.fn(() => client),
    mockFormatGraphqlUrl: vi.fn((url: string) => `${url}/graphql`),
    mockGetDeviceHeaders: vi.fn().mockResolvedValue({ "x-device-id": "test-device" }),
    mockSyncMutation: vi.fn(),
    mockEnqueueAndSync: vi.fn(),
    mockClient: client,
    mockListProjectsQuery: "LIST_PROJECTS_QUERY_MOCK",
    mockGetProjectQuery: "GET_PROJECT_QUERY_MOCK",
    mockCreateProjectMutation: "CREATE_PROJECT_MUTATION_MOCK",
    mockUpdateProjectMutation: "UPDATE_PROJECT_MUTATION_MOCK",
    mockDeleteProjectMutation: "DELETE_PROJECT_MUTATION_MOCK",
    mockProjectDocumentsQuery: "PROJECT_DOCUMENTS_QUERY_MOCK",
    mockAddProjectDocumentMutation: "ADD_PROJECT_DOCUMENT_MUTATION_MOCK",
    mockDeleteProjectDocumentMutation: "DELETE_PROJECT_DOCUMENT_MUTATION_MOCK",
  };
});

// =============================================================================
// Module-level mocks
// =============================================================================

vi.mock("../../../../../../shared/graphql/apollo-client.graphql", () => ({
  getApolloClient: mockGetApolloClient,
}));

vi.mock("../../../../../../shared/utils/sync.util", () => ({
  formatGraphqlUrl: mockFormatGraphqlUrl,
  getDeviceHeaders: mockGetDeviceHeaders,
  syncMutation: mockSyncMutation,
  enqueueAndSync: mockEnqueueAndSync,
  registerSyncMutation: vi.fn(),
}));

vi.mock("../../graphql/project.graphql", () => ({
  LIST_PROJECTS_QUERY: mockListProjectsQuery,
  GET_PROJECT_QUERY: mockGetProjectQuery,
  CREATE_PROJECT_MUTATION: mockCreateProjectMutation,
  UPDATE_PROJECT_MUTATION: mockUpdateProjectMutation,
  DELETE_PROJECT_MUTATION: mockDeleteProjectMutation,
  PROJECT_DOCUMENTS_QUERY: mockProjectDocumentsQuery,
  ADD_PROJECT_DOCUMENT_MUTATION: mockAddProjectDocumentMutation,
  DELETE_PROJECT_DOCUMENT_MUTATION: mockDeleteProjectDocumentMutation,
}));

// =============================================================================
// Module under test
// =============================================================================

import {
  fetchProjects,
  fetchProject,
  createProject,
  updateProject,
  deleteProject,
  fetchProjectDocuments,
  addProjectDocument,
  deleteProjectDocument,
} from "../project.service";

// =============================================================================
// Helpers
// =============================================================================

const SERVER = "http://test:8000";
const PROJECT_ID = "550e8400-e29b-41d4-a716-446655440000";

const MOCK_PROJECT = {
  id: PROJECT_ID,
  code: "PRJ-001",
  name: "Test Project",
  description: "A test project",
  budget: 100000,
  deadline: "2026-12-31",
  status: "active",
  priority: "high",
  serviceProvider: "Test Corp",
  notes: "",
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

const MOCK_PROJECT_DOCUMENT = {
  id: "660e8400-e29b-41d4-a716-446655440001",
  projectId: PROJECT_ID,
  identity: "doc-1",
  url: "https://example.com/doc.pdf",
  fileName: "doc.pdf",
  fileSize: 1024,
  mimeType: "application/pdf",
  isPinned: false,
  shareToken: null,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "2026-01-01T00:00:00Z",
};

// =============================================================================
// fetchProjects
// =============================================================================

describe("fetchProjects", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns empty array when serverUrl is empty", async () => {
    const result = await fetchProjects("");

    expect(result).toEqual([]);
    expect(mockFormatGraphqlUrl).not.toHaveBeenCalled();
    expect(mockGetDeviceHeaders).not.toHaveBeenCalled();
    expect(mockGetApolloClient).not.toHaveBeenCalled();
  });

  it("returns projects on success", async () => {
    const projects = [MOCK_PROJECT];
    mockClient.query.mockResolvedValue({
      data: { projects },
    });

    const result = await fetchProjects(SERVER);

    expect(result).toEqual(projects);
    expect(mockFormatGraphqlUrl).toHaveBeenCalledWith(SERVER);
    expect(mockGetDeviceHeaders).toHaveBeenCalled();
    expect(mockGetApolloClient).toHaveBeenCalledWith(
      `${SERVER}/graphql`,
      { "x-device-id": "test-device" },
    );
    expect(mockClient.query).toHaveBeenCalledWith({
      query: mockListProjectsQuery,
      fetchPolicy: "network-only",
      context: { headers: { "x-device-id": "test-device" } },
    });
  });

  it("returns empty array when data.projects is undefined", async () => {
    mockClient.query.mockResolvedValue({
      data: { projects: undefined },
    });

    const result = await fetchProjects(SERVER);

    expect(result).toEqual([]);
  });

  it("returns empty array when data is null", async () => {
    mockClient.query.mockResolvedValue({
      data: null,
    });

    const result = await fetchProjects(SERVER);

    expect(result).toEqual([]);
  });

  it("returns empty array on error", async () => {
    mockClient.query.mockRejectedValue(new Error("Network error"));

    const result = await fetchProjects(SERVER);

    expect(result).toEqual([]);
  });
});

// =============================================================================
// fetchProject
// =============================================================================

describe("fetchProject", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns null when serverUrl is empty", async () => {
    const result = await fetchProject("", PROJECT_ID);

    expect(result).toBeNull();
    expect(mockFormatGraphqlUrl).not.toHaveBeenCalled();
    expect(mockGetDeviceHeaders).not.toHaveBeenCalled();
    expect(mockGetApolloClient).not.toHaveBeenCalled();
  });

  it("returns project on success", async () => {
    mockClient.query.mockResolvedValue({
      data: { project: MOCK_PROJECT },
    });

    const result = await fetchProject(SERVER, PROJECT_ID);

    expect(result).toEqual(MOCK_PROJECT);
    expect(mockClient.query).toHaveBeenCalledWith({
      query: mockGetProjectQuery,
      variables: { id: PROJECT_ID },
      fetchPolicy: "network-only",
      context: { headers: { "x-device-id": "test-device" } },
    });
  });

  it("returns null when data.project is undefined", async () => {
    mockClient.query.mockResolvedValue({
      data: { project: undefined },
    });

    const result = await fetchProject(SERVER, PROJECT_ID);

    expect(result).toBeNull();
  });

  it("returns null when data is null", async () => {
    mockClient.query.mockResolvedValue({
      data: null,
    });

    const result = await fetchProject(SERVER, PROJECT_ID);

    expect(result).toBeNull();
  });

  it("returns null on error", async () => {
    mockClient.query.mockRejectedValue(new Error("Network error"));

    const result = await fetchProject(SERVER, PROJECT_ID);

    expect(result).toBeNull();
  });
});

// =============================================================================
// createProject
// =============================================================================

describe("createProject", () => {
  const CREATE_INPUT = {
    code: "PRJ-001",
    name: "Test Project",
    description: "A test project",
    budget: 100000,
    deadline: "2026-12-31",
    priority: "high",
    serviceProvider: "Test Corp",
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws when serverUrl is empty", async () => {
    await expect(createProject("", CREATE_INPUT)).rejects.toThrow("Server URL required");
    expect(mockSyncMutation).not.toHaveBeenCalled();
  });

  it("returns created project on success", async () => {
    const created = { ...MOCK_PROJECT };
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: { createProject: created },
    });

    const result = await createProject(SERVER, CREATE_INPUT);

    expect(result).toEqual(created);
    expect(mockSyncMutation).toHaveBeenCalledWith(
      mockCreateProjectMutation,
      { input: CREATE_INPUT },
      "project",
      "create",
      SERVER,
    );
  });

  it("throws when syncMutation returns error", async () => {
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: { createProject: null },
      error: "Validation failed",
    });

    await expect(createProject(SERVER, CREATE_INPUT)).rejects.toThrow("Validation failed");
  });

  it("throws with fallback message when syncMutation error is undefined", async () => {
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: { createProject: null },
      error: undefined,
    });

    await expect(createProject(SERVER, CREATE_INPUT)).rejects.toThrow("Failed to create project");
  });

  it("throws when syncMutation returns no data", async () => {
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: null,
      error: "Something went wrong",
    });

    await expect(createProject(SERVER, CREATE_INPUT)).rejects.toThrow("Something went wrong");
  });

  it("throws when createProject is null in data", async () => {
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: { createProject: null },
      error: "Server error",
    });

    await expect(createProject(SERVER, CREATE_INPUT)).rejects.toThrow("Server error");
  });
});

// =============================================================================
// updateProject
// =============================================================================

describe("updateProject", () => {
  const UPDATE_INPUT = {
    name: "Updated Project",
    budget: 200000,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws when serverUrl is empty", async () => {
    await expect(updateProject("", PROJECT_ID, UPDATE_INPUT)).rejects.toThrow("Server URL required");
    expect(mockSyncMutation).not.toHaveBeenCalled();
  });

  it("returns updated project on success", async () => {
    const updated = { ...MOCK_PROJECT, name: "Updated Project", budget: 200000 };
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: { updateProject: updated },
    });

    const result = await updateProject(SERVER, PROJECT_ID, UPDATE_INPUT);

    expect(result).toEqual(updated);
    expect(mockSyncMutation).toHaveBeenCalledWith(
      mockUpdateProjectMutation,
      { id: PROJECT_ID, input: UPDATE_INPUT },
      "project",
      "update",
      SERVER,
    );
  });

  it("throws when syncMutation returns error", async () => {
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: { updateProject: null },
      error: "Not found",
    });

    await expect(updateProject(SERVER, PROJECT_ID, UPDATE_INPUT)).rejects.toThrow("Not found");
  });

  it("throws with fallback message when updateProject is null and error is undefined", async () => {
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: { updateProject: null },
      error: undefined,
    });

    await expect(updateProject(SERVER, PROJECT_ID, UPDATE_INPUT)).rejects.toThrow("Failed to update project");
  });

  it("throws when syncMutation returns null data with error", async () => {
    mockSyncMutation.mockResolvedValue({
      success: true,
      data: null,
      error: "Server error",
    });

    await expect(updateProject(SERVER, PROJECT_ID, UPDATE_INPUT)).rejects.toThrow("Server error");
  });
});

// =============================================================================
// deleteProject
// =============================================================================

describe("deleteProject", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns false when serverUrl is empty", async () => {
    const result = await deleteProject("", PROJECT_ID);

    expect(result).toBe(false);
    expect(mockEnqueueAndSync).not.toHaveBeenCalled();
    expect(mockFormatGraphqlUrl).not.toHaveBeenCalled();
  });

  it("returns data.deleteProject on success", async () => {
    mockClient.mutate.mockResolvedValue({
      data: { deleteProject: true },
    });

    const result = await deleteProject(SERVER, PROJECT_ID);

    expect(result).toBe(true);
    expect(mockEnqueueAndSync).toHaveBeenCalledWith(
      "project",
      "delete",
      { id: PROJECT_ID },
      SERVER,
    );
    expect(mockClient.mutate).toHaveBeenCalledWith({
      mutation: mockDeleteProjectMutation,
      variables: { id: PROJECT_ID },
      context: { headers: { "x-device-id": "test-device" } },
    });
  });

  it("returns false when data.deleteProject is false", async () => {
    mockClient.mutate.mockResolvedValue({
      data: { deleteProject: false },
    });

    const result = await deleteProject(SERVER, PROJECT_ID);

    expect(result).toBe(false);
  });

  it("returns true when data.deleteProject is undefined (fallback)", async () => {
    mockClient.mutate.mockResolvedValue({
      data: { deleteProject: undefined },
    });

    const result = await deleteProject(SERVER, PROJECT_ID);

    expect(result).toBe(true);
  });

  it("returns true when data is null (fallback)", async () => {
    mockClient.mutate.mockResolvedValue({
      data: null,
    });

    const result = await deleteProject(SERVER, PROJECT_ID);

    expect(result).toBe(true);
  });

  it("returns true on error", async () => {
    mockClient.mutate.mockRejectedValue(new Error("Network error"));

    const result = await deleteProject(SERVER, PROJECT_ID);

    expect(result).toBe(true);
    expect(mockEnqueueAndSync).toHaveBeenCalledTimes(1);
  });

  it("calls enqueueAndSync before client.mutate", async () => {
    mockClient.mutate.mockResolvedValue({
      data: { deleteProject: true },
    });

    await deleteProject(SERVER, PROJECT_ID);

    expect(mockEnqueueAndSync).toHaveBeenCalledBefore(mockClient.mutate);
  });
});

// =============================================================================
// fetchProjectDocuments
// =============================================================================

describe("fetchProjectDocuments", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns empty array when serverUrl is empty", async () => {
    const result = await fetchProjectDocuments("", PROJECT_ID);

    expect(result).toEqual([]);
    expect(mockFormatGraphqlUrl).not.toHaveBeenCalled();
    expect(mockGetDeviceHeaders).not.toHaveBeenCalled();
    expect(mockGetApolloClient).not.toHaveBeenCalled();
  });

  it("returns documents on success", async () => {
    const documents = [MOCK_PROJECT_DOCUMENT];
    mockClient.query.mockResolvedValue({
      data: { projectDocuments: documents },
    });

    const result = await fetchProjectDocuments(SERVER, PROJECT_ID);

    expect(result).toEqual(documents);
    expect(mockClient.query).toHaveBeenCalledWith({
      query: mockProjectDocumentsQuery,
      variables: { projectId: PROJECT_ID },
      fetchPolicy: "network-only",
      context: { headers: { "x-device-id": "test-device" } },
    });
  });

  it("returns empty array when data.projectDocuments is undefined", async () => {
    mockClient.query.mockResolvedValue({
      data: { projectDocuments: undefined },
    });

    const result = await fetchProjectDocuments(SERVER, PROJECT_ID);

    expect(result).toEqual([]);
  });

  it("returns empty array when data is null", async () => {
    mockClient.query.mockResolvedValue({
      data: null,
    });

    const result = await fetchProjectDocuments(SERVER, PROJECT_ID);

    expect(result).toEqual([]);
  });

  it("returns empty array on error", async () => {
    mockClient.query.mockRejectedValue(new Error("Network error"));

    const result = await fetchProjectDocuments(SERVER, PROJECT_ID);

    expect(result).toEqual([]);
  });
});

// =============================================================================
// addProjectDocument
// =============================================================================

describe("addProjectDocument", () => {
  const ADD_INPUT = {
    identity: "doc-1",
    fileName: "doc.pdf",
    fileSize: 1024,
    mimeType: "application/pdf",
    url: "https://example.com/doc.pdf",
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws when serverUrl is empty", async () => {
    await expect(addProjectDocument("", PROJECT_ID, ADD_INPUT)).rejects.toThrow("Server URL required");
    expect(mockClient.mutate).not.toHaveBeenCalled();
  });

  it("returns document on success", async () => {
    mockClient.mutate.mockResolvedValue({
      data: { addProjectDocument: MOCK_PROJECT_DOCUMENT },
    });

    const result = await addProjectDocument(SERVER, PROJECT_ID, ADD_INPUT);

    expect(result).toEqual(MOCK_PROJECT_DOCUMENT);
    expect(mockClient.mutate).toHaveBeenCalledWith({
      mutation: mockAddProjectDocumentMutation,
      variables: { projectId: PROJECT_ID, input: ADD_INPUT },
      context: { headers: { "x-device-id": "test-device" } },
    });
  });

  it("throws when client.mutate returns error", async () => {
    mockClient.mutate.mockRejectedValue(new Error("Network error"));

    await expect(addProjectDocument(SERVER, PROJECT_ID, ADD_INPUT)).rejects.toThrow("Network error");
  });

  it("throws when addProjectDocument is null in data", async () => {
    mockClient.mutate.mockResolvedValue({
      data: { addProjectDocument: null },
    });

    await expect(addProjectDocument(SERVER, PROJECT_ID, ADD_INPUT)).rejects.toThrow("Failed to add document");
  });

  it("throws when data is null", async () => {
    mockClient.mutate.mockResolvedValue({
      data: null,
    });

    await expect(addProjectDocument(SERVER, PROJECT_ID, ADD_INPUT)).rejects.toThrow("Failed to add document");
  });
});

// =============================================================================
// deleteProjectDocument
// =============================================================================

describe("deleteProjectDocument", () => {
  const DOCUMENT_ID = "660e8400-e29b-41d4-a716-446655440001";

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns false when serverUrl is empty", async () => {
    const result = await deleteProjectDocument("", DOCUMENT_ID);

    expect(result).toBe(false);
    expect(mockFormatGraphqlUrl).not.toHaveBeenCalled();
    expect(mockGetDeviceHeaders).not.toHaveBeenCalled();
    expect(mockGetApolloClient).not.toHaveBeenCalled();
  });

  it("returns true on successful delete", async () => {
    mockClient.mutate.mockResolvedValue({
      data: { deleteProjectDocument: true },
    });

    const result = await deleteProjectDocument(SERVER, DOCUMENT_ID);

    expect(result).toBe(true);
    expect(mockClient.mutate).toHaveBeenCalledWith({
      mutation: mockDeleteProjectDocumentMutation,
      variables: { id: DOCUMENT_ID },
      context: { headers: { "x-device-id": "test-device" } },
    });
  });

  it("returns true when data is null", async () => {
    mockClient.mutate.mockResolvedValue({
      data: null,
    });

    const result = await deleteProjectDocument(SERVER, DOCUMENT_ID);

    expect(result).toBe(true);
  });

  it("returns true when mutate throws", async () => {
    mockClient.mutate.mockRejectedValue(new Error("Network error"));

    const result = await deleteProjectDocument(SERVER, DOCUMENT_ID);

    expect(result).toBe(true);
  });
});
