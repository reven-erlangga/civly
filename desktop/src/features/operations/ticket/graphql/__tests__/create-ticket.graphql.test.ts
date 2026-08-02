import { describe, it, expect } from "vitest";
import { CREATE_TICKET_MUTATION } from "../create-ticket.graphql";

describe("CREATE_TICKET_MUTATION", () => {
    it("is a gql tagged template literal (DocumentNode)", () => {
        expect(CREATE_TICKET_MUTATION).toBeDefined();
        expect(CREATE_TICKET_MUTATION.kind).toBe("Document");
        expect(CREATE_TICKET_MUTATION.definitions).toBeDefined();
        expect(Array.isArray(CREATE_TICKET_MUTATION.definitions)).toBe(true);
        expect(CREATE_TICKET_MUTATION.definitions.length).toBe(1);
    });

    it("defines a mutation named OpenTicket", () => {
        const [def] = CREATE_TICKET_MUTATION.definitions as any[];
        expect(def.kind).toBe("OperationDefinition");
        expect(def.operation).toBe("mutation");
        expect(def.name?.value).toBe("OpenTicket");
    });

    it("accepts a $input: CreateTicketInput! variable", () => {
        const [def] = CREATE_TICKET_MUTATION.definitions as any[];
        expect(def.variableDefinitions).toHaveLength(1);
        const [varDef] = def.variableDefinitions;
        expect(varDef.variable.name.value).toBe("input");
        expect(varDef.type.kind).toBe("NonNullType");
        expect(varDef.type.type.kind).toBe("NamedType");
        expect(varDef.type.type.name.value).toBe("CreateTicketInput");
    });

    it("queries createTicket with id, title, status, priority, attachmentAssetIds, and createdBy fields", () => {
        const [def] = CREATE_TICKET_MUTATION.definitions as any[];
        const selections = def.selectionSet.selections;
        expect(selections).toHaveLength(1);
        const [field] = selections;
        expect(field.name.value).toBe("createTicket");
        expect(field.selectionSet.selections).toHaveLength(6);
        const fieldNames = field.selectionSet.selections.map(
            (s: any) => s.name.value,
        );
        expect(fieldNames).toContain("id");
        expect(fieldNames).toContain("title");
        expect(fieldNames).toContain("status");
        expect(fieldNames).toContain("priority");
        expect(fieldNames).toContain("attachmentAssetIds");
        expect(fieldNames).toContain("createdBy");
    });
});
