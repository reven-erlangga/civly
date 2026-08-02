import { describe, it, expect } from "vitest";
import type { Banner, GetBannersQueryData, GetBannersQueryVariables, GetBannerByIdQueryData, GetBannerByIdQueryVariables, BannersStreamSubscriptionData, BannersStreamSubscriptionVariables } from "../banner.type";

describe("Banner interface", () => {
  it("shapes a full banner object", () => {
    const banner: Banner = {
      id: "b-1",
      title: "Welcome",
      content: "Hello world",
      isActive: true,
      startAt: "2026-01-01T00:00:00Z",
      endAt: "2026-12-31T00:00:00Z",
      createdAt: "2026-01-01T00:00:00Z",
    };
    expect(banner.id).toBe("b-1");
    expect(banner.isActive).toBe(true);
    expect(banner.content).toBe("Hello world");
  });

  it("allows null startAt and endAt", () => {
    const banner: Banner = {
      id: "b-2",
      title: "Always",
      content: "Content",
      isActive: false,
      startAt: null,
      endAt: null,
      createdAt: "2026-01-01T00:00:00Z",
    };
    expect(banner.startAt).toBeNull();
    expect(banner.endAt).toBeNull();
  });
});

describe("GetBannersQueryData", () => {
  it("shapes query data with banners array", () => {
    const data: GetBannersQueryData = { banners: [] };
    expect(data.banners).toEqual([]);
  });
});

describe("GetBannersQueryVariables", () => {
  it("shapes query variables", () => {
    const vars: GetBannersQueryVariables = { isActive: true };
    expect(vars.isActive).toBe(true);
  });
});

describe("GetBannerByIdQueryData", () => {
  it("shapes query data with nullable banner", () => {
    const data: GetBannerByIdQueryData = { banner: null };
    expect(data.banner).toBeNull();
  });
});

describe("GetBannerByIdQueryVariables", () => {
  it("shapes query variables", () => {
    const vars: GetBannerByIdQueryVariables = { id: "b-1" };
    expect(vars.id).toBe("b-1");
  });
});

describe("BannersStreamSubscriptionData", () => {
  it("shapes subscription data", () => {
    const data: BannersStreamSubscriptionData = {
      bannersStream: { id: "b-1", title: "A", content: "C", isActive: true, startAt: null, endAt: null, createdAt: "" },
    };
    expect(data.bannersStream.id).toBe("b-1");
  });
});

describe("BannersStreamSubscriptionVariables", () => {
  it("shapes subscription variables", () => {
    const vars: BannersStreamSubscriptionVariables = { isActive: true };
    expect(vars.isActive).toBe(true);
  });

  it("allows empty variables", () => {
    const vars: BannersStreamSubscriptionVariables = {};
    expect(vars.isActive).toBeUndefined();
  });
});
