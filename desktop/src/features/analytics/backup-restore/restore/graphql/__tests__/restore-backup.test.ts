import { describe, it, expect } from "vitest";
import { RESTORE_BACKUP_MUTATION } from "../restore-backup.graphql";

describe("RESTORE_BACKUP_MUTATION", () => {
  it("is defined as a gql DocumentNode", () => {
    expect(RESTORE_BACKUP_MUTATION).toBeDefined();
    expect(typeof RESTORE_BACKUP_MUTATION).toBe("object");
    expect(RESTORE_BACKUP_MUTATION.definitions).toBeDefined();
  });

  it("has operation type 'mutation'", () => {
    const definition = RESTORE_BACKUP_MUTATION.definitions?.[0] as any;
    expect(definition?.operation).toBe("mutation");
  });

  it("has operation name 'RestoreBackup'", () => {
    const definition = RESTORE_BACKUP_MUTATION.definitions?.[0] as any;
    expect(definition?.name?.value).toBe("RestoreBackup");
  });

  it("has $id variable of type UUID", () => {
    const printed = RESTORE_BACKUP_MUTATION.loc?.source?.body ?? "";
    expect(printed).toContain("$id: UUID!");
  });

  it("calls restoreBackup mutation with $id", () => {
    const printed = RESTORE_BACKUP_MUTATION.loc?.source?.body ?? "";
    expect(printed).toContain("restoreBackup(id: $id)");
  });

  it("has exactly one variable definition", () => {
    const definition = RESTORE_BACKUP_MUTATION.definitions?.[0] as any;
    expect(definition?.variableDefinitions).toHaveLength(1);
  });
});
