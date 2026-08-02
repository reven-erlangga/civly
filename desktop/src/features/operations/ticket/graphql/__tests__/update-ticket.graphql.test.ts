import { describe, it, expect } from "vitest";
import { UPDATE_TICKET_MUTATION } from "../update-ticket.graphql";

describe("UPDATE_TICKET_MUTATION", () => {
  const doc = UPDATE_TICKET_MUTATION;
  const def = doc.definitions[0];

  it("is a gql DocumentNode", () => {
    expect(doc.definitions).toHaveLength(1);
    expect(def.kind).toBe("OperationDefinition");
  });

  it("has operation name 'ResolveTicket' and type 'mutation'", () => {
    if (def.kind === "OperationDefinition") {
      expect(def.name?.value).toBe("ResolveTicket");
      expect(def.operation).toBe("mutation");
    }
  });

  it("declares $id: UUID! and $input: UpdateTicketInput! variables", () => {
    if (def.kind === "OperationDefinition") {
      const vars = def.variableDefinitions ?? [];
      expect(vars).toHaveLength(2);
      const varNames = vars.map((v) => v.variable.name.value);
      expect(varNames).toContain("id");
      expect(varNames).toContain("input");
    }
  });

  it("selects 'updateTicket' with expected subfields", () => {
    if (def.kind === "OperationDefinition") {
      const field = def.selectionSet.selections[0];
      expect(field.kind).toBe("Field");
      if (field.kind === "Field") {
        expect(field.name.value).toBe("updateTicket");
        const subfields = field.selectionSet?.selections
          .filter((s) => s.kind === "Field")
          .map((s) => (s as any).name.value);
        expect(subfields).toEqual(
          expect.arrayContaining(["id", "title", "status", "priority"]),
        );
      }
    }
  });

  it("source string matches expected mutation", () => {
    const body = doc.loc?.source.body ?? "";
    expect(body).toContain("mutation ResolveTicket");
    expect(body).toContain("$id: UUID!");
    expect(body).toContain("$input: UpdateTicketInput!");
    expect(body).toContain("updateTicket(id: $id, ticketData: $input)");
  });
});
