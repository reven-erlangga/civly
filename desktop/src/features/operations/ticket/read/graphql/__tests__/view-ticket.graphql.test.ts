import { describe, it, expect } from "vitest";
import { VIEW_TICKET_QUERY } from "../view-ticket.graphql";

describe("VIEW_TICKET_QUERY", () => {
    it("is a gql tagged template literal (DocumentNode)", () => {
        expect(VIEW_TICKET_QUERY).toBeDefined();
        expect(VIEW_TICKET_QUERY.kind).toBe("Document");
        expect(VIEW_TICKET_QUERY.definitions).toBeDefined();
        expect(Array.isArray(VIEW_TICKET_QUERY.definitions)).toBe(true);
        expect(VIEW_TICKET_QUERY.definitions.length).toBe(1);
    });

    it("defines a query named ViewTicket", () => {
        const [def] = VIEW_TICKET_QUERY.definitions as any[];
        expect(def.kind).toBe("OperationDefinition");
        expect(def.operation).toBe("query");
        expect(def.name?.value).toBe("ViewTicket");
    });

    it("accepts $id: UUID! variable", () => {
        const [def] = VIEW_TICKET_QUERY.definitions as any[];
        expect(def.variableDefinitions).toHaveLength(1);
        const [idVar] = def.variableDefinitions;

        expect(idVar.variable.name.value).toBe("id");
        expect(idVar.type.kind).toBe("NonNullType");
        expect(idVar.type.type.kind).toBe("NamedType");
        expect(idVar.type.type.name.value).toBe("UUID");
    });

    it("queries ticket with $id argument", () => {
        const [def] = VIEW_TICKET_QUERY.definitions as any[];
        const selections = def.selectionSet.selections;
        expect(selections).toHaveLength(1);
        const [field] = selections;
        expect(field.name.value).toBe("ticket");

        // Verify $id argument
        expect(field.arguments).toHaveLength(1);
        expect(field.arguments[0].name.value).toBe("id");
        expect(field.arguments[0].value.kind).toBe("Variable");
        expect(field.arguments[0].value.name.value).toBe("id");
    });

    it("selects all top-level ticket fields", () => {
        const [def] = VIEW_TICKET_QUERY.definitions as any[];
        const ticketField = def.selectionSet.selections[0];
        const fieldNames = ticketField.selectionSet.selections.map(
            (s: any) => s.name.value,
        );

        expect(fieldNames).toContain("id");
        expect(fieldNames).toContain("title");
        expect(fieldNames).toContain("description");
        expect(fieldNames).toContain("status");
        expect(fieldNames).toContain("priority");
        expect(fieldNames).toContain("attachmentAssetIds");
        expect(fieldNames).toContain("attachments");
        expect(fieldNames).toContain("createdBy");
        expect(fieldNames).toContain("createdAt");
        expect(fieldNames).toContain("updatedAt");
    });

    it("selects all nested attachment fields", () => {
        const [def] = VIEW_TICKET_QUERY.definitions as any[];
        const ticketField = def.selectionSet.selections[0];
        const attachmentsField = ticketField.selectionSet.selections.find(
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

    it("has selection count of 10 ticket fields + 1 nested attachments", () => {
        const [def] = VIEW_TICKET_QUERY.definitions as any[];
        const ticketField = def.selectionSet.selections[0];
        // 10 top-level fields: id, title, description, status, priority,
        // attachmentAssetIds, attachments, createdBy, createdAt, updatedAt
        expect(ticketField.selectionSet.selections).toHaveLength(10);
    });
});
