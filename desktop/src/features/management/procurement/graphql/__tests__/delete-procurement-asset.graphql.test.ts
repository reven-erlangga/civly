import { describe, it, expect } from "vitest";
import { DELETE_PROCUREMENT_ASSET_MUTATION } from "../delete-procurement-asset.graphql";

describe("DELETE_PROCUREMENT_ASSET_MUTATION", () => {
  it("is defined", () => {
    expect(DELETE_PROCUREMENT_ASSET_MUTATION).toBeDefined();
  });

  it("contains the DeleteProcurementAsset mutation", () => {
    const body = DELETE_PROCUREMENT_ASSET_MUTATION.loc?.source?.body || "";
    expect(body).toContain("mutation DeleteProcurementAsset");
    expect(body).toContain("$id: UUID!");
  });
});
