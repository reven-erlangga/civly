import { describe, it, expect } from "vitest";
import { LIST_BACKUPS_QUERY } from "../list-backups.graphql";

describe("LIST_BACKUPS_QUERY", () => {
  it("is defined as a gql DocumentNode", () => {
    expect(LIST_BACKUPS_QUERY).toBeDefined();
    expect(typeof LIST_BACKUPS_QUERY).toBe("object");
    expect(LIST_BACKUPS_QUERY.definitions).toBeDefined();
  });

  it("has operation type 'query'", () => {
    const definition = LIST_BACKUPS_QUERY.definitions?.[0] as any;
    expect(definition?.operation).toBe("query");
  });

  it("has operation name 'Backups'", () => {
    const definition = LIST_BACKUPS_QUERY.definitions?.[0] as any;
    expect(definition?.name?.value).toBe("Backups");
  });

  it("queries the backups field", () => {
    const printed = LIST_BACKUPS_QUERY.loc?.source?.body ?? "";
    expect(printed).toContain("backups");
  });

  it("selects id field", () => {
    const printed = LIST_BACKUPS_QUERY.loc?.source?.body ?? "";
    expect(printed).toContain("id");
  });

  it("selects filename field", () => {
    const printed = LIST_BACKUPS_QUERY.loc?.source?.body ?? "";
    expect(printed).toContain("filename");
  });

  it("selects fileSize field", () => {
    const printed = LIST_BACKUPS_QUERY.loc?.source?.body ?? "";
    expect(printed).toContain("fileSize");
  });

  it("selects status field", () => {
    const printed = LIST_BACKUPS_QUERY.loc?.source?.body ?? "";
    expect(printed).toContain("status");
  });

  it("selects meta field", () => {
    const printed = LIST_BACKUPS_QUERY.loc?.source?.body ?? "";
    expect(printed).toContain("meta");
  });

  it("selects createdAt field", () => {
    const printed = LIST_BACKUPS_QUERY.loc?.source?.body ?? "";
    expect(printed).toContain("createdAt");
  });

  it("selects restoredAt field", () => {
    const printed = LIST_BACKUPS_QUERY.loc?.source?.body ?? "";
    expect(printed).toContain("restoredAt");
  });

  it("selects filePath field", () => {
    const printed = LIST_BACKUPS_QUERY.loc?.source?.body ?? "";
    expect(printed).toContain("filePath");
  });

  it("has no variables", () => {
    const definition = LIST_BACKUPS_QUERY.definitions?.[0] as any;
    expect(definition?.variableDefinitions ?? []).toHaveLength(0);
  });
});
