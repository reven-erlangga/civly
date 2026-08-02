import { describe, it, expect } from "vitest";
import { DELETE_TICKET_MUTATION } from "../delete-ticket.graphql";

describe("DELETE_TICKET_MUTATION", () => {
    it("is a gql tagged template literal (DocumentNode)", () => {
        expect(DELETE_TICKET_MUTATION).toBeDefined();
        expect(DELETE_TICKET_MUTATION.kind).toBe("Document");
        expect(DELETE_TICKET_MUTATION.definitions).toBeDefined();
        expect(Array.isArray(DELETE_TICKET_MUTATION.definitions)).toBe(true);
        expect(DELETE_TICKET_MUTATION.definitions.length).toBe(1);
    });

    it("defines a mutation named RemoveTicket", () => {
        const [def] = DELETE_TICKET_MUTATION.definitions as any[];
        expect(def.kind).toBe("OperationDefinition");
        expect(def.operation).toBe("mutation");
        expect(def.name?.value).toBe("RemoveTicket");
    });

    it("accepts a $id: UUID! variable", () => {
        const [def] = DELETE_TICKET_MUTATION.definitions as any[];
        expect(def.variableDefinitions).toHaveLength(1);
        const [varDef] = def.variableDefinitions;
        expect(varDef.variable.name.value).toBe("id");
        expect(varDef.type.kind).toBe("NonNullType");
        expect(varDef.type.type.kind).toBe("NamedType");
        expect(varDef.type.type.name.value).toBe("UUID");
    });

    it("calls deleteTicket with the id variable and has no sub-selections (scalar return)", () => {
        const [def] = DELETE_TICKET_MUTATION.definitions as any[];
        const selections = def.selectionSet.selections;
        expect(selections).toHaveLength(1);
        const [field] = selections;
        expect(field.name.value).toBe("deleteTicket");
        expect(field.arguments).toHaveLength(1);
        const [arg] = field.arguments;
        expect(arg.name.value).toBe("id");
        expect(arg.value.kind).toBe("Variable");
        expect(arg.value.name.value).toBe("id");
        expect(field.selectionSet).toBeUndefined();
    });
});
