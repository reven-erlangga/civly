import { describe, it, expect } from "vitest";
import { ADD_PROCUREMENT_ASSET_MUTATION } from "../add-procurement-asset.graphql";

describe("ADD_PROCUREMENT_ASSET_MUTATION", () => {
  it("is defined", () => {
    expect(ADD_PROCUREMENT_ASSET_MUTATION).toBeDefined();
  });

  it("contains the AddProcurementAsset mutation", () => {
    const body = ADD_PROCUREMENT_ASSET_MUTATION.loc?.source?.body || "";
    expect(body).toContain("mutation AddProcurementAsset");
    expect(body).toContain("$procurementId: UUID!");
    expect(body).toContain("CreateProcurementAssetInput");
  });

  it("requests asset fields", () => {
    const body = ADD_PROCUREMENT_ASSET_MUTATION.loc?.source?.body || "";
    expect(body).toContain("assetName");
    expect(body).toContain("specification");
    expect(body).toContain("quantity");
    expect(body).toContain("unit");
  });
});
