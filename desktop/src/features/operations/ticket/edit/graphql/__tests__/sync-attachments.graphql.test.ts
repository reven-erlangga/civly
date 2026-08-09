import { describe, it, expect } from "vitest";
import { SYNC_ATTACHMENTS_MUTATION } from "../sync-attachments.graphql";

describe("SYNC_ATTACHMENTS_MUTATION", () => {
    it("is a gql tagged template literal (DocumentNode)", () => {
        expect(SYNC_ATTACHMENTS_MUTATION).toBeDefined();
        expect(SYNC_ATTACHMENTS_MUTATION.kind).toBe("Document");
        expect(SYNC_ATTACHMENTS_MUTATION.definitions).toBeDefined();
        expect(Array.isArray(SYNC_ATTACHMENTS_MUTATION.definitions)).toBe(true);
        expect(SYNC_ATTACHMENTS_MUTATION.definitions.length).toBe(1);
    });

    it("defines a mutation named SyncAttachments", () => {
        const [def] = SYNC_ATTACHMENTS_MUTATION.definitions as any[];
        expect(def.kind).toBe("OperationDefinition");
        expect(def.operation).toBe("mutation");
        expect(def.name?.value).toBe("SyncAttachments");
    });

    it("accepts $ticketId: UUID! and $assetIds: [UUID!]! variables", () => {
        const [def] = SYNC_ATTACHMENTS_MUTATION.definitions as any[];
        expect(def.variableDefinitions).toHaveLength(2);
        const [ticketIdVar, assetIdsVar] = def.variableDefinitions;

        expect(ticketIdVar.variable.name.value).toBe("ticketId");
        expect(ticketIdVar.type.kind).toBe("NonNullType");
        expect(ticketIdVar.type.type.kind).toBe("NamedType");
        expect(ticketIdVar.type.type.name.value).toBe("UUID");

        expect(assetIdsVar.variable.name.value).toBe("assetIds");
        expect(assetIdsVar.type.kind).toBe("NonNullType");
        expect(assetIdsVar.type.type.kind).toBe("ListType");
        expect(assetIdsVar.type.type.type.kind).toBe("NonNullType");
        expect(assetIdsVar.type.type.type.type.kind).toBe("NamedType");
        expect(assetIdsVar.type.type.type.type.name.value).toBe("UUID");
    });

    it("calls syncTicketAttachments with ticketId and assetIds variables and returns ticket with attachments", () => {
        const [def] = SYNC_ATTACHMENTS_MUTATION.definitions as any[];
        const selections = def.selectionSet.selections;
        expect(selections).toHaveLength(1);
        const [field] = selections;
        expect(field.name.value).toBe("syncTicketAttachments");

        // Verify arguments
        expect(field.arguments).toHaveLength(2);
        const argNames = field.arguments.map((a: any) => a.name.value);
        expect(argNames).toContain("ticketId");
        expect(argNames).toContain("assetIds");

        // Verify top-level selection fields
        const fieldNames = field.selectionSet.selections.map(
            (s: any) => s.name.value,
        );
        expect(fieldNames).toContain("id");
        expect(fieldNames).toContain("title");
        expect(fieldNames).toContain("attachmentAssetIds");
        expect(fieldNames).toContain("attachments");

        // Verify nested attachments fields
        const attachmentsField = field.selectionSet.selections.find(
            (s: any) => s.name.value === "attachments",
        );
        expect(attachmentsField).toBeDefined();
        expect(attachmentsField.selectionSet).toBeDefined();
        const attachmentFieldNames =
            attachmentsField.selectionSet.selections.map((s: any) => s.name.value);
        expect(attachmentFieldNames).toContain("id");
        expect(attachmentFieldNames).toContain("name");
        expect(attachmentFieldNames).toContain("filePath");
        expect(attachmentFieldNames).toContain("fileSize");
        expect(attachmentFieldNames).toContain("mimeType");
    });
});
