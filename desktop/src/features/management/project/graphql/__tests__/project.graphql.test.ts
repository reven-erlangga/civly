import { describe, it, expect } from "vitest";
import { print } from "graphql";
import {
  LIST_PROJECTS_QUERY,
  GET_PROJECT_QUERY,
  CREATE_PROJECT_MUTATION,
  UPDATE_PROJECT_MUTATION,
  DELETE_PROJECT_MUTATION,
  PROJECT_DOCUMENTS_QUERY,
  SHARED_PROJECT_DOCUMENT_QUERY,
  ADD_PROJECT_DOCUMENT_MUTATION,
  UPDATE_PROJECT_DOCUMENT_MUTATION,
  DELETE_PROJECT_DOCUMENT_MUTATION,
  PIN_PROJECT_DOCUMENT_MUTATION,
  UNPIN_PROJECT_DOCUMENT_MUTATION,
  SHARE_PROJECT_DOCUMENT_MUTATION,
} from "../project.graphql";

describe("LIST_PROJECTS_QUERY", () => {
  it("should be a gql tagged template literal (DocumentNode)", () => {
    expect(LIST_PROJECTS_QUERY).toBeTruthy();
    expect(LIST_PROJECTS_QUERY.kind).toBe("Document");
  });

  it("should define the Projects query operation", () => {
    const doc = print(LIST_PROJECTS_QUERY);
    expect(doc).toContain("query Projects");
  });

  it("should query all expected fields", () => {
    const doc = print(LIST_PROJECTS_QUERY);
    const expectedFields = ["id", "code", "name", "description", "budget", "deadline", "status", "priority", "serviceProvider", "notes", "createdAt", "updatedAt"];
    for (const field of expectedFields) {
      expect(doc).toContain(field);
    }
  });
});

describe("GET_PROJECT_QUERY", () => {
  it("should be a gql tagged template literal (DocumentNode)", () => {
    expect(GET_PROJECT_QUERY).toBeTruthy();
    expect(GET_PROJECT_QUERY.kind).toBe("Document");
  });

  it("should define the Project query operation with UUID variable", () => {
    const doc = print(GET_PROJECT_QUERY);
    expect(doc).toContain("query Project");
    expect(doc).toContain("$id: UUID!");
  });

  it("should query all expected fields including officerId and clientId", () => {
    const doc = print(GET_PROJECT_QUERY);
    const expectedFields = ["id", "code", "name", "description", "budget", "deadline", "status", "priority", "serviceProvider", "officerId", "clientId", "notes", "createdAt", "updatedAt"];
    for (const field of expectedFields) {
      expect(doc).toContain(field);
    }
  });
});

describe("CREATE_PROJECT_MUTATION", () => {
  it("should be a gql tagged template literal (DocumentNode)", () => {
    expect(CREATE_PROJECT_MUTATION).toBeTruthy();
    expect(CREATE_PROJECT_MUTATION.kind).toBe("Document");
  });

  it("should define the CreateProject mutation with CreateProjectInput variable", () => {
    const doc = print(CREATE_PROJECT_MUTATION);
    expect(doc).toContain("mutation CreateProject");
    expect(doc).toContain("$input: CreateProjectInput!");
  });

  it("should return expected fields on project creation", () => {
    const doc = print(CREATE_PROJECT_MUTATION);
    const expectedFields = ["id", "code", "name", "description", "budget", "deadline", "status", "priority", "serviceProvider", "notes", "createdAt"];
    for (const field of expectedFields) {
      expect(doc).toContain(field);
    }
  });
});

describe("UPDATE_PROJECT_MUTATION", () => {
  it("should be a gql tagged template literal (DocumentNode)", () => {
    expect(UPDATE_PROJECT_MUTATION).toBeTruthy();
    expect(UPDATE_PROJECT_MUTATION.kind).toBe("Document");
  });

  it("should define the UpdateProject mutation with UUID and UpdateProjectInput variables", () => {
    const doc = print(UPDATE_PROJECT_MUTATION);
    expect(doc).toContain("mutation UpdateProject");
    expect(doc).toContain("$id: UUID!");
    expect(doc).toContain("$input: UpdateProjectInput!");
  });

  it("should return expected fields on project update", () => {
    const doc = print(UPDATE_PROJECT_MUTATION);
    const expectedFields = ["id", "code", "name", "description", "budget", "deadline", "status", "priority", "serviceProvider", "notes", "updatedAt"];
    for (const field of expectedFields) {
      expect(doc).toContain(field);
    }
  });
});

describe("DELETE_PROJECT_MUTATION", () => {
  it("should be a gql tagged template literal (DocumentNode)", () => {
    expect(DELETE_PROJECT_MUTATION).toBeTruthy();
    expect(DELETE_PROJECT_MUTATION.kind).toBe("Document");
  });

  it("should define the DeleteProject mutation with UUID variable", () => {
    const doc = print(DELETE_PROJECT_MUTATION);
    expect(doc).toContain("mutation DeleteProject");
    expect(doc).toContain("$id: UUID!");
  });

  it("should return just the deleteProject boolean field", () => {
    const doc = print(DELETE_PROJECT_MUTATION);
    expect(doc).toContain("deleteProject(id");
  });
});

describe("PROJECT_DOCUMENTS_QUERY", () => {
  it("should be a gql tagged template literal (DocumentNode)", () => {
    expect(PROJECT_DOCUMENTS_QUERY).toBeTruthy();
    expect(PROJECT_DOCUMENTS_QUERY.kind).toBe("Document");
  });

  it("should define the ProjectDocuments query with UUID variable", () => {
    const doc = print(PROJECT_DOCUMENTS_QUERY);
    expect(doc).toContain("query ProjectDocuments");
    expect(doc).toContain("$projectId: UUID!");
  });

  it("should query all document fields", () => {
    const doc = print(PROJECT_DOCUMENTS_QUERY);
    const expectedFields = ["id", "projectId", "identity", "url", "fileName", "fileSize", "mimeType", "isPinned", "shareToken", "createdAt", "updatedAt"];
    for (const field of expectedFields) {
      expect(doc).toContain(field);
    }
  });
});

describe("SHARED_PROJECT_DOCUMENT_QUERY", () => {
  it("should be a gql tagged template literal (DocumentNode)", () => {
    expect(SHARED_PROJECT_DOCUMENT_QUERY).toBeTruthy();
    expect(SHARED_PROJECT_DOCUMENT_QUERY.kind).toBe("Document");
  });

  it("should define the SharedProjectDocument query with String variable", () => {
    const doc = print(SHARED_PROJECT_DOCUMENT_QUERY);
    expect(doc).toContain("query SharedProjectDocument");
    expect(doc).toContain("$shareToken: String!");
  });

  it("should query expected fields", () => {
    const doc = print(SHARED_PROJECT_DOCUMENT_QUERY);
    const expectedFields = ["id", "projectId", "url", "fileName", "fileSize", "mimeType", "createdAt"];
    for (const field of expectedFields) {
      expect(doc).toContain(field);
    }
  });
});

describe("ADD_PROJECT_DOCUMENT_MUTATION", () => {
  it("should be a gql tagged template literal (DocumentNode)", () => {
    expect(ADD_PROJECT_DOCUMENT_MUTATION).toBeTruthy();
    expect(ADD_PROJECT_DOCUMENT_MUTATION.kind).toBe("Document");
  });

  it("should define the AddProjectDocument mutation with UUID and AddProjectDocumentInput variables", () => {
    const doc = print(ADD_PROJECT_DOCUMENT_MUTATION);
    expect(doc).toContain("mutation AddProjectDocument");
    expect(doc).toContain("$projectId: UUID!");
    expect(doc).toContain("$input: AddProjectDocumentInput!");
  });

  it("should return expected fields on document add", () => {
    const doc = print(ADD_PROJECT_DOCUMENT_MUTATION);
    const expectedFields = ["id", "projectId", "identity", "url", "fileName", "fileSize", "mimeType", "isPinned", "createdAt", "updatedAt"];
    for (const field of expectedFields) {
      expect(doc).toContain(field);
    }
  });
});

describe("UPDATE_PROJECT_DOCUMENT_MUTATION", () => {
  it("should be a gql tagged template literal (DocumentNode)", () => {
    expect(UPDATE_PROJECT_DOCUMENT_MUTATION).toBeTruthy();
    expect(UPDATE_PROJECT_DOCUMENT_MUTATION.kind).toBe("Document");
  });

  it("should define the UpdateProjectDocument mutation with UUID and UpdateProjectDocumentInput variables", () => {
    const doc = print(UPDATE_PROJECT_DOCUMENT_MUTATION);
    expect(doc).toContain("mutation UpdateProjectDocument");
    expect(doc).toContain("$id: UUID!");
    expect(doc).toContain("$input: UpdateProjectDocumentInput!");
  });

  it("should return expected fields on document update", () => {
    const doc = print(UPDATE_PROJECT_DOCUMENT_MUTATION);
    const expectedFields = ["id", "projectId", "url", "fileName", "fileSize", "mimeType", "isPinned", "updatedAt"];
    for (const field of expectedFields) {
      expect(doc).toContain(field);
    }
  });
});

describe("DELETE_PROJECT_DOCUMENT_MUTATION", () => {
  it("should be a gql tagged template literal (DocumentNode)", () => {
    expect(DELETE_PROJECT_DOCUMENT_MUTATION).toBeTruthy();
    expect(DELETE_PROJECT_DOCUMENT_MUTATION.kind).toBe("Document");
  });

  it("should define the DeleteProjectDocument mutation with UUID variable", () => {
    const doc = print(DELETE_PROJECT_DOCUMENT_MUTATION);
    expect(doc).toContain("mutation DeleteProjectDocument");
    expect(doc).toContain("$id: UUID!");
  });
});

describe("PIN_PROJECT_DOCUMENT_MUTATION", () => {
  it("should be a gql tagged template literal (DocumentNode)", () => {
    expect(PIN_PROJECT_DOCUMENT_MUTATION).toBeTruthy();
    expect(PIN_PROJECT_DOCUMENT_MUTATION.kind).toBe("Document");
  });

  it("should define the PinProjectDocument mutation with UUID variable", () => {
    const doc = print(PIN_PROJECT_DOCUMENT_MUTATION);
    expect(doc).toContain("mutation PinProjectDocument");
    expect(doc).toContain("$id: UUID!");
  });

  it("should return id and isPinned fields", () => {
    const doc = print(PIN_PROJECT_DOCUMENT_MUTATION);
    expect(doc).toContain("isPinned");
  });
});

describe("UNPIN_PROJECT_DOCUMENT_MUTATION", () => {
  it("should be a gql tagged template literal (DocumentNode)", () => {
    expect(UNPIN_PROJECT_DOCUMENT_MUTATION).toBeTruthy();
    expect(UNPIN_PROJECT_DOCUMENT_MUTATION.kind).toBe("Document");
  });

  it("should define the UnpinProjectDocument mutation with UUID variable", () => {
    const doc = print(UNPIN_PROJECT_DOCUMENT_MUTATION);
    expect(doc).toContain("mutation UnpinProjectDocument");
    expect(doc).toContain("$id: UUID!");
  });

  it("should return id and isPinned fields", () => {
    const doc = print(UNPIN_PROJECT_DOCUMENT_MUTATION);
    expect(doc).toContain("isPinned");
  });
});

describe("SHARE_PROJECT_DOCUMENT_MUTATION", () => {
  it("should be a gql tagged template literal (DocumentNode)", () => {
    expect(SHARE_PROJECT_DOCUMENT_MUTATION).toBeTruthy();
    expect(SHARE_PROJECT_DOCUMENT_MUTATION.kind).toBe("Document");
  });

  it("should define the ShareProjectDocument mutation with UUID variable", () => {
    const doc = print(SHARE_PROJECT_DOCUMENT_MUTATION);
    expect(doc).toContain("mutation ShareProjectDocument");
    expect(doc).toContain("$id: UUID!");
  });

  it("should return shareToken and shareUrl fields", () => {
    const doc = print(SHARE_PROJECT_DOCUMENT_MUTATION);
    expect(doc).toContain("shareToken");
    expect(doc).toContain("shareUrl");
  });
});
