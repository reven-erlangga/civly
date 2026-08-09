import { describe, it, expect } from "vitest";
import { PROCUREMENT_ASSETS_QUERY } from "../procurement-assets.graphql";

describe("PROCUREMENT_ASSETS_QUERY", () => {
  it("is defined", () => {
    expect(PROCUREMENT_ASSETS_QUERY).toBeDefined();
  });

  it("contains the ProcurementAssets query with procurementId variable", () => {
    const body = PROCUREMENT_ASSETS_QUERY.loc?.source?.body || "";
    expect(body).toContain("query ProcurementAssets");
    expect(body).toContain("$procurementId: UUID!");
  });

  it("requests asset fields", () => {
    const body = PROCUREMENT_ASSETS_QUERY.loc?.source?.body || "";
    expect(body).toContain("id");
    expect(body).toContain("procurementId");
    expect(body).toContain("assetName");
    expect(body).toContain("specification");
    expect(body).toContain("quantity");
    expect(body).toContain("unit");
  });
});
