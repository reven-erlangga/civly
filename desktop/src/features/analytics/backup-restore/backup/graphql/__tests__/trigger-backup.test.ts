import { describe, it, expect } from "vitest";
import { TRIGGER_BACKUP_MUTATION } from "../trigger-backup.graphql";

describe("TRIGGER_BACKUP_MUTATION", () => {
  it("is defined as a gql DocumentNode", () => {
    expect(TRIGGER_BACKUP_MUTATION).toBeDefined();
    expect(typeof TRIGGER_BACKUP_MUTATION).toBe("object");
    expect(TRIGGER_BACKUP_MUTATION.definitions).toBeDefined();
  });

  it("has operation type 'mutation'", () => {
    const definition = TRIGGER_BACKUP_MUTATION.definitions?.[0] as any;
    expect(definition?.operation).toBe("mutation");
  });

  it("has operation name 'TriggerBackup'", () => {
    const definition = TRIGGER_BACKUP_MUTATION.definitions?.[0] as any;
    expect(definition?.name?.value).toBe("TriggerBackup");
  });

  it("has no variables", () => {
    const definition = TRIGGER_BACKUP_MUTATION.definitions?.[0] as any;
    expect(definition?.variableDefinitions ?? []).toHaveLength(0);
  });

  it("calls triggerBackup mutation", () => {
    const printed = TRIGGER_BACKUP_MUTATION.loc?.source?.body ?? "";
    expect(printed).toContain("triggerBackup");
  });

  it("selects id field", () => {
    const printed = TRIGGER_BACKUP_MUTATION.loc?.source?.body ?? "";
    expect(printed).toContain("id");
  });

  it("selects filename field", () => {
    const printed = TRIGGER_BACKUP_MUTATION.loc?.source?.body ?? "";
    expect(printed).toContain("filename");
  });

  it("selects fileSize field", () => {
    const printed = TRIGGER_BACKUP_MUTATION.loc?.source?.body ?? "";
    expect(printed).toContain("fileSize");
  });

  it("selects status field", () => {
    const printed = TRIGGER_BACKUP_MUTATION.loc?.source?.body ?? "";
    expect(printed).toContain("status");
  });

  it("selects meta field", () => {
    const printed = TRIGGER_BACKUP_MUTATION.loc?.source?.body ?? "";
    expect(printed).toContain("meta");
  });

  it("selects createdAt field", () => {
    const printed = TRIGGER_BACKUP_MUTATION.loc?.source?.body ?? "";
    expect(printed).toContain("createdAt");
  });

  it("selects restoredAt field", () => {
    const printed = TRIGGER_BACKUP_MUTATION.loc?.source?.body ?? "";
    expect(printed).toContain("restoredAt");
  });

  it("selects filePath field", () => {
    const printed = TRIGGER_BACKUP_MUTATION.loc?.source?.body ?? "";
    expect(printed).toContain("filePath");
  });
});
