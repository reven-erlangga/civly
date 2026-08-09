import { describe, it, expect } from "vitest";
import { DELETE_PROCUREMENT_MUTATION } from "../delete-procurement.graphql";

describe("DELETE_PROCUREMENT_MUTATION", () => {
  it("is defined", () => {
    expect(DELETE_PROCUREMENT_MUTATION).toBeDefined();
  });

  it("contains the DeleteProcurement mutation", () => {
    const body = DELETE_PROCUREMENT_MUTATION.loc?.source?.body || "";
    expect(body).toContain("mutation DeleteProcurement");
    expect(body).toContain("$id: UUID!");
  });
});
