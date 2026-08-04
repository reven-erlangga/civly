import { describe, it, expect } from "vitest";
import { UPDATE_PROCUREMENT_ASSET_MUTATION } from "../update-procurement-asset.graphql";

describe("UPDATE_PROCUREMENT_ASSET_MUTATION", () => {
  it("is defined", () => {
    expect(UPDATE_PROCUREMENT_ASSET_MUTATION).toBeDefined();
  });

  it("contains the UpdateProcurementAsset mutation", () => {
    const body = UPDATE_PROCUREMENT_ASSET_MUTATION.loc?.source?.body || "";
    expect(body).toContain("mutation UpdateProcurementAsset");
    expect(body).toContain("$id: UUID!");
    expect(body).toContain("UpdateProcurementAssetInput");
  });

  it("requests asset fields", () => {
    const body = UPDATE_PROCUREMENT_ASSET_MUTATION.loc?.source?.body || "";
    expect(body).toContain("assetName");
    expect(body).toContain("specification");
    expect(body).toContain("quantity");
    expect(body).toContain("unit");
  });
});
