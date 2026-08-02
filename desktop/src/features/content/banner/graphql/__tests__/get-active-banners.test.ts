import { describe, it, expect } from "vitest";
import {
  GET_ACTIVE_BANNERS_GRAPHQL,
  GET_BANNER_BY_ID_GRAPHQL,
  BANNERS_STREAM_SUBSCRIPTION_GRAPHQL,
} from "../get-active-banners.graphql";

describe("GET_ACTIVE_BANNERS_GRAPHQL", () => {
  it("is defined as a gql document", () => {
    expect(GET_ACTIVE_BANNERS_GRAPHQL).toBeDefined();
    expect(typeof GET_ACTIVE_BANNERS_GRAPHQL).toBe("object");
  });

  it("contains GetActiveBanners operation", () => {
    const doc = GET_ACTIVE_BANNERS_GRAPHQL;
    const printed = doc.loc?.source?.body ?? "";
    expect(printed).toContain("query GetActiveBanners");
  });

  it("includes isActive variable", () => {
    const printed = GET_ACTIVE_BANNERS_GRAPHQL.loc?.source?.body ?? "";
    expect(printed).toContain("$isActive: Boolean!");
  });

  it("queries the banners field", () => {
    const printed = GET_ACTIVE_BANNERS_GRAPHQL.loc?.source?.body ?? "";
    expect(printed).toContain("banners(isActive: $isActive)");
  });

  it("selects id, title, content, isActive, startAt, endAt, createdAt", () => {
    const printed = GET_ACTIVE_BANNERS_GRAPHQL.loc?.source?.body ?? "";
    expect(printed).toContain("id");
    expect(printed).toContain("title");
    expect(printed).toContain("content");
    expect(printed).toContain("isActive");
    expect(printed).toContain("startAt");
    expect(printed).toContain("endAt");
    expect(printed).toContain("createdAt");
  });
});

describe("GET_BANNER_BY_ID_GRAPHQL", () => {
  it("is defined as a gql document", () => {
    expect(GET_BANNER_BY_ID_GRAPHQL).toBeDefined();
    expect(typeof GET_BANNER_BY_ID_GRAPHQL).toBe("object");
  });

  it("contains GetBannerById operation", () => {
    const printed = GET_BANNER_BY_ID_GRAPHQL.loc?.source?.body ?? "";
    expect(printed).toContain("query GetBannerById");
  });

  it("includes id variable", () => {
    const printed = GET_BANNER_BY_ID_GRAPHQL.loc?.source?.body ?? "";
    expect(printed).toContain("$id: ID!");
  });

  it("queries the banner field with id argument", () => {
    const printed = GET_BANNER_BY_ID_GRAPHQL.loc?.source?.body ?? "";
    expect(printed).toContain("banner(id: $id)");
  });

  it("selects all banner fields", () => {
    const printed = GET_BANNER_BY_ID_GRAPHQL.loc?.source?.body ?? "";
    expect(printed).toContain("id");
    expect(printed).toContain("title");
    expect(printed).toContain("content");
    expect(printed).toContain("isActive");
    expect(printed).toContain("startAt");
    expect(printed).toContain("endAt");
    expect(printed).toContain("createdAt");
  });
});

describe("BANNERS_STREAM_SUBSCRIPTION_GRAPHQL", () => {
  it("is defined as a gql document", () => {
    expect(BANNERS_STREAM_SUBSCRIPTION_GRAPHQL).toBeDefined();
    expect(typeof BANNERS_STREAM_SUBSCRIPTION_GRAPHQL).toBe("object");
  });

  it("contains BannersStream subscription operation", () => {
    const printed = BANNERS_STREAM_SUBSCRIPTION_GRAPHQL.loc?.source?.body ?? "";
    expect(printed).toContain("subscription BannersStream");
  });

  it("includes optional isActive variable", () => {
    const printed = BANNERS_STREAM_SUBSCRIPTION_GRAPHQL.loc?.source?.body ?? "";
    expect(printed).toContain("$isActive: Boolean");
    // No "!" means it's optional
    expect(printed).not.toContain("$isActive: Boolean!");
  });

  it("queries the bannersStream field", () => {
    const printed = BANNERS_STREAM_SUBSCRIPTION_GRAPHQL.loc?.source?.body ?? "";
    expect(printed).toContain("bannersStream(isActive: $isActive)");
  });

  it("selects all banner fields", () => {
    const printed = BANNERS_STREAM_SUBSCRIPTION_GRAPHQL.loc?.source?.body ?? "";
    expect(printed).toContain("id");
    expect(printed).toContain("title");
    expect(printed).toContain("content");
    expect(printed).toContain("isActive");
    expect(printed).toContain("startAt");
    expect(printed).toContain("endAt");
    expect(printed).toContain("createdAt");
  });

  it("each export is a distinct document", () => {
    expect(GET_ACTIVE_BANNERS_GRAPHQL).not.toBe(GET_BANNER_BY_ID_GRAPHQL);
    expect(GET_ACTIVE_BANNERS_GRAPHQL).not.toBe(BANNERS_STREAM_SUBSCRIPTION_GRAPHQL);
    expect(GET_BANNER_BY_ID_GRAPHQL).not.toBe(BANNERS_STREAM_SUBSCRIPTION_GRAPHQL);
  });
});
