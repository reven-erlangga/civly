import { describe, it, expect } from "vitest";
import { LIST_TICKETS_QUERY } from "../list-tickets.graphql";

describe("LIST_TICKETS_QUERY", () => {
    it("is a gql tagged template literal (DocumentNode)", () => {
        expect(LIST_TICKETS_QUERY).toBeDefined();
        expect(LIST_TICKETS_QUERY.kind).toBe("Document");
        expect(LIST_TICKETS_QUERY.definitions).toBeDefined();
        expect(Array.isArray(LIST_TICKETS_QUERY.definitions)).toBe(true);
        expect(LIST_TICKETS_QUERY.definitions.length).toBe(1);
    });

    it("defines a query named SearchTickets", () => {
        const [def] = LIST_TICKETS_QUERY.definitions as any[];
        expect(def.kind).toBe("OperationDefinition");
        expect(def.operation).toBe("query");
        expect(def.name?.value).toBe("SearchTickets");
    });

    it("accepts $status: String and $priority: String variables", () => {
        const [def] = LIST_TICKETS_QUERY.definitions as any[];
        expect(def.variableDefinitions).toHaveLength(2);
        const [statusVar, priorityVar] = def.variableDefinitions;

        expect(statusVar.variable.name.value).toBe("status");
        expect(statusVar.type.kind).toBe("NamedType");
        expect(statusVar.type.name.value).toBe("String");

        expect(priorityVar.variable.name.value).toBe("priority");
        expect(priorityVar.type.kind).toBe("NamedType");
        expect(priorityVar.type.name.value).toBe("String");
    });

    it("queries listTickets with pagination args and returns paginated data", () => {
        const [def] = LIST_TICKETS_QUERY.definitions as any[];
        const selections = def.selectionSet.selections;
        expect(selections).toHaveLength(1);
        const [field] = selections;
        expect(field.name.value).toBe("listTickets");

        // Verify pagination arguments
        expect(field.arguments).toHaveLength(5);
        const argNames = field.arguments.map((a: any) => a.name.value);
        expect(argNames).toContain("page");
        expect(argNames).toContain("limit");
        expect(argNames).toContain("sort");
        expect(argNames).toContain("filterStatus");
        expect(argNames).toContain("filterPriority");

        // Verify pagination meta fields
        const metaFields = field.selectionSet.selections.filter(
            (s: any) => s.name.value !== "data",
        );
        const metaNames = metaFields.map((s: any) => s.name.value);
        expect(metaNames).toContain("page");
        expect(metaNames).toContain("limit");
        expect(metaNames).toContain("total");
        expect(metaNames).toContain("totalPages");

        // Verify data fields
        const dataField = field.selectionSet.selections.find(
            (s: any) => s.name.value === "data",
        );
        expect(dataField).toBeDefined();
        expect(dataField.selectionSet).toBeDefined();
        const dataFieldNames = dataField.selectionSet.selections.map(
            (s: any) => s.name.value,
        );
        expect(dataFieldNames).toContain("id");
        expect(dataFieldNames).toContain("title");
        expect(dataFieldNames).toContain("status");
        expect(dataFieldNames).toContain("priority");
        expect(dataFieldNames).toContain("attachmentAssetIds");
        expect(dataFieldNames).toContain("attachments");

        // Verify nested attachments fields
        const attachmentsField = dataField.selectionSet.selections.find(
            (s: any) => s.name.value === "attachments",
        );
        expect(attachmentsField).toBeDefined();
        expect(attachmentsField.selectionSet).toBeDefined();
        const attachmentFieldNames =
            attachmentsField.selectionSet.selections.map((s: any) => s.name.value);
        expect(attachmentFieldNames).toContain("id");
        expect(attachmentFieldNames).toContain("name");
        expect(attachmentFieldNames).toContain("filePath");
        expect(attachmentFieldNames).toContain("mimeType");
    });
});
