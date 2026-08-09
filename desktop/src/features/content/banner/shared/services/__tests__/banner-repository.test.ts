import { describe, it, expect, vi, beforeEach } from "vitest";

const mockQuery = vi.fn();
const mockSubscribe = vi.fn();
const mockGetApolloClient = vi.fn((...args: any[]) => ({
  query: mockQuery,
  subscribe: mockSubscribe,
}));
const mockFormatGraphqlUrl = vi.fn((url: string) => `${url}/graphql`);
const mockGetDeviceHeaders = vi.fn(() => Promise.resolve({ "X-Device": "test" }));

vi.mock("@shared/graphql/apollo-client.graphql", () => ({
  getApolloClient: (...args: any[]) => mockGetApolloClient(...args),
}));
vi.mock("@shared/utils/sync.util", () => ({
  formatGraphqlUrl: (url: string) => mockFormatGraphqlUrl(url),
  getDeviceHeaders: () => mockGetDeviceHeaders(),
}));

import { isWithinSchedule, sortBanners, mapActiveBanners, fetchActiveBanners, fetchBannerById, subscribeBannersStream } from "../banner-repository.service";

describe("isWithinSchedule", () => {
  it("returns true when no startAt and no endAt", () => {
    const banner = { id: "1", title: "B1", content: "C", isActive: true, startAt: null, endAt: null, createdAt: "" };
    expect(isWithinSchedule(banner, 1000)).toBe(true);
  });

  it("returns true when within schedule", () => {
    const banner = { id: "1", title: "B1", content: "C", isActive: true, startAt: "2026-01-01T00:00:00Z", endAt: "2026-12-31T00:00:00Z", createdAt: "" };
    expect(isWithinSchedule(banner, Date.parse("2026-06-15T00:00:00Z"))).toBe(true);
  });

  it("returns false when before startAt", () => {
    const banner = { id: "1", title: "B1", content: "C", isActive: true, startAt: "2026-06-01T00:00:00Z", endAt: null, createdAt: "" };
    expect(isWithinSchedule(banner, Date.parse("2026-01-01T00:00:00Z"))).toBe(false);
  });

  it("returns false when after endAt", () => {
    const banner = { id: "1", title: "B1", content: "C", isActive: true, startAt: null, endAt: "2026-06-01T00:00:00Z", createdAt: "" };
    expect(isWithinSchedule(banner, Date.parse("2026-12-01T00:00:00Z"))).toBe(false);
  });

  it("returns false when startAt is NaN", () => {
    const banner = { id: "1", title: "B1", content: "C", isActive: true, startAt: "invalid-date", endAt: null, createdAt: "" };
    expect(isWithinSchedule(banner, 1000)).toBe(false);
  });

  it("returns false when endAt is NaN", () => {
    const banner = { id: "1", title: "B1", content: "C", isActive: true, startAt: null, endAt: "invalid-date", createdAt: "" };
    expect(isWithinSchedule(banner, 1000)).toBe(false);
  });

  it("includes exact boundary start/inclusive", () => {
    const banner = { id: "1", title: "B1", content: "C", isActive: true, startAt: "2026-01-01T00:00:00Z", endAt: null, createdAt: "" };
    expect(isWithinSchedule(banner, Date.parse("2026-01-01T00:00:00Z"))).toBe(true);
  });

  it("includes exact boundary end/inclusive", () => {
    const banner = { id: "1", title: "B1", content: "C", isActive: true, startAt: null, endAt: "2026-01-01T00:00:00Z", createdAt: "" };
    expect(isWithinSchedule(banner, Date.parse("2026-01-01T00:00:00Z"))).toBe(true);
  });
});

describe("sortBanners", () => {
  it("sorts by startAt ascending", () => {
    const a = { id: "1", title: "A", content: "C", isActive: true, startAt: "2026-02-01T00:00:00Z", endAt: null, createdAt: "2026-01-01T00:00:00Z" };
    const b = { id: "2", title: "B", content: "C", isActive: true, startAt: "2026-01-01T00:00:00Z", endAt: null, createdAt: "2026-01-02T00:00:00Z" };
    expect(sortBanners(a, b)).toBeGreaterThan(0);
    expect(sortBanners(b, a)).toBeLessThan(0);
  });

  it("sorts by createdAt descending when startAt ties", () => {
    const a = { id: "1", title: "A", content: "C", isActive: true, startAt: "2026-01-01T00:00:00Z", endAt: null, createdAt: "2026-01-02T00:00:00Z" };
    const b = { id: "2", title: "B", content: "C", isActive: true, startAt: "2026-01-01T00:00:00Z", endAt: null, createdAt: "2026-01-01T00:00:00Z" };
    expect(sortBanners(a, b)).toBeLessThan(0); // A created later sorts first
  });

  it("handles null startAt as infinity", () => {
    const a = { id: "1", title: "A", content: "C", isActive: true, startAt: null, endAt: null, createdAt: "2026-01-01T00:00:00Z" };
    const b = { id: "2", title: "B", content: "C", isActive: true, startAt: "2026-01-01T00:00:00Z", endAt: null, createdAt: "2026-01-02T00:00:00Z" };
    expect(sortBanners(a, b)).toBeGreaterThan(0);
    expect(sortBanners(b, a)).toBeLessThan(0);
  });
});

describe("mapActiveBanners", () => {
  it("filters inactive banners and only schedules valid ones", () => {
    const banners = [
      { id: "1", title: "A", content: "C", isActive: false, startAt: null, endAt: null, createdAt: "2026-01-01T00:00:00Z" },
      { id: "2", title: "B", content: "C", isActive: true, startAt: null, endAt: null, createdAt: "2026-01-02T00:00:00Z" },
    ];
    const result = mapActiveBanners(banners);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("2");
  });

  it("filters out-of-schedule banners", () => {
    const banners = [
      { id: "1", title: "A", content: "C", isActive: true, startAt: "2099-01-01T00:00:00Z", endAt: null, createdAt: "" },
      { id: "2", title: "B", content: "C", isActive: true, startAt: null, endAt: null, createdAt: "" },
    ];
    const result = mapActiveBanners(banners);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("2");
  });

  it("returns empty for null input", () => {
    expect(mapActiveBanners(null)).toEqual([]);
  });

  it("returns empty for undefined input", () => {
    expect(mapActiveBanners(undefined)).toEqual([]);
  });

  it("returns sorted active within-schedule banners", () => {
    const banners = [
      { id: "2", title: "B", content: "C", isActive: true, startAt: "2026-02-01T00:00:00Z", endAt: null, createdAt: "2026-01-01T00:00:00Z" },
      { id: "1", title: "A", content: "C", isActive: true, startAt: "2026-01-01T00:00:00Z", endAt: null, createdAt: "2026-01-02T00:00:00Z" },
    ];
    const result = mapActiveBanners(banners);
    expect(result[0].id).toBe("1"); // earlier startAt sorts first
  });
});

describe("fetchActiveBanners", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns empty array when serverUrl is empty", async () => {
    const result = await fetchActiveBanners("");
    expect(result).toEqual([]);
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("returns mapped banners on success", async () => {
    const banners = [
      { id: "1", title: "A", content: "C", isActive: true, startAt: null, endAt: null, createdAt: "2026-01-01T00:00:00Z" },
    ];
    mockQuery.mockResolvedValue({ data: { banners } });
    const result = await fetchActiveBanners("http://server:8000");
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("1");
  });

  it("re-throws errors", async () => {
    mockQuery.mockRejectedValue(new Error("GraphQL error"));
    await expect(fetchActiveBanners("http://server:8000")).rejects.toThrow("GraphQL error");
  });

  it("wraps non-Error throws", async () => {
    mockQuery.mockRejectedValue("string error");
    await expect(fetchActiveBanners("http://server:8000")).rejects.toThrow("string error");
  });

  it("uses provided fetchPolicy", async () => {
    mockQuery.mockResolvedValue({ data: { banners: [] } });
    await fetchActiveBanners("http://server:8000", "network-only");
    expect(mockQuery).toHaveBeenCalledWith(
      expect.objectContaining({ fetchPolicy: "network-only" })
    );
  });
});

describe("fetchBannerById", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns null when serverUrl is empty", async () => {
    expect(await fetchBannerById("", "id-1")).toBeNull();
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("returns null when id is empty", async () => {
    expect(await fetchBannerById("http://server:8000", "")).toBeNull();
    expect(mockQuery).not.toHaveBeenCalled();
  });

  it("returns banner on success", async () => {
    const banner = { id: "1", title: "A", content: "C", isActive: true, startAt: null, endAt: null, createdAt: "" };
    mockQuery.mockResolvedValue({ data: { banner } });
    const result = await fetchBannerById("http://server:8000", "1");
    expect(result).toEqual(banner);
  });

  it("returns null when banner is null", async () => {
    mockQuery.mockResolvedValue({ data: { banner: null } });
    const result = await fetchBannerById("http://server:8000", "1");
    expect(result).toBeNull();
  });

  it("returns null on error (does not throw)", async () => {
    mockQuery.mockRejectedValue(new Error("Error"));
    const result = await fetchBannerById("http://server:8000", "1");
    expect(result).toBeNull();
  });
});

describe("subscribeBannersStream", () => {
  let mockSubscription: { unsubscribe: ReturnType<typeof vi.fn>; subscribe?: any };

  beforeEach(() => {
    vi.clearAllMocks();
    mockSubscription = { unsubscribe: vi.fn() };
    mockSubscribe.mockReturnValue({ subscribe: vi.fn((callbacks: any) => {
      mockSubscription.subscribe = callbacks;
      return mockSubscription;
    }) });
  });

  it("returns noop when serverUrl is empty", () => {
    const unsubscribe = subscribeBannersStream("", () => {});
    expect(unsubscribe).toBeInstanceOf(Function);
    expect(mockSubscribe).not.toHaveBeenCalled();
  });

  it("creates subscription and returns unsubscribe function", async () => {
    const onNext = vi.fn();
    const unsubscribe = await subscribeBannersStream("http://server:8000", onNext);
    expect(mockSubscribe).toHaveBeenCalled();
    expect(unsubscribe).toBeInstanceOf(Function);
  });

  it("calls onNext when data received", async () => {
    const onNext = vi.fn();
    await subscribeBannersStream("http://server:8000", onNext);
    const callbacks = mockSubscribe.mock.results[0].value.subscribe.mock.calls[0][0];
    callbacks.next({ data: { bannersStream: { id: "1", title: "A", content: "C", isActive: true, startAt: null, endAt: null, createdAt: "" } } });
    expect(onNext).toHaveBeenCalledWith(expect.objectContaining({ id: "1" }));
  });

  it("does not call onNext when bannersStream is null", async () => {
    const onNext = vi.fn();
    await subscribeBannersStream("http://server:8000", onNext);
    const callbacks = mockSubscribe.mock.results[0].value.subscribe.mock.calls[0][0];
    callbacks.next({ data: { bannersStream: null } });
    expect(onNext).not.toHaveBeenCalled();
  });

  it("calls onError when error occurs", async () => {
    const onNext = vi.fn();
    const onError = vi.fn();
    await subscribeBannersStream("http://server:8000", onNext, onError);
    const callbacks = mockSubscribe.mock.results[0].value.subscribe.mock.calls[0][0];
    callbacks.error(new Error("Stream error"));
    expect(onError).toHaveBeenCalledWith(new Error("Stream error"));
  });

  it("unsubscribe invokes the subscription unsubscribe", async () => {
    const unsubscribe = await subscribeBannersStream("http://server:8000", vi.fn());
    unsubscribe();
    expect(mockSubscription.unsubscribe).toHaveBeenCalled();
  });
});
