import { describe, it, expect, vi, beforeEach } from "vitest";

const { mockInvoke } = vi.hoisted(() => ({ mockInvoke: vi.fn() }));

vi.mock("@tauri-apps/api/core", () => ({
  invoke: (...args: unknown[]) => mockInvoke(...args),
}));

const SUMMARY = {
  companyCount: 3,
  topCompanies: [],
  procurementTotal: 5,
  procurementActive: 2,
  procurementCompleted: 1,
};

describe("dashboard-summary.service", () => {
  beforeEach(() => {
    mockInvoke.mockReset();
    vi.resetModules();
  });

  it("fetches once and serves the session cache afterwards", async () => {
    mockInvoke.mockResolvedValue(SUMMARY);
    const { loadDashboardSummary } = await import(
      "./dashboard-summary.service"
    );

    const first = await loadDashboardSummary();
    const second = await loadDashboardSummary();

    expect(first).toEqual(SUMMARY);
    expect(second).toEqual(SUMMARY);
    expect(mockInvoke).toHaveBeenCalledTimes(1);
    expect(mockInvoke).toHaveBeenCalledWith("dashboard_summary");
  });

  it("refetches after invalidation", async () => {
    mockInvoke.mockResolvedValue(SUMMARY);
    const { loadDashboardSummary, invalidateDashboardSummary } = await import(
      "./dashboard-summary.service"
    );

    await loadDashboardSummary();
    invalidateDashboardSummary();
    await loadDashboardSummary();

    expect(mockInvoke).toHaveBeenCalledTimes(2);
  });

  it("invalidates when a mutation event fires", async () => {
    mockInvoke.mockResolvedValue(SUMMARY);
    const { loadDashboardSummary } = await import(
      "./dashboard-summary.service"
    );

    await loadDashboardSummary();
    window.dispatchEvent(new CustomEvent("civly:company-changed"));
    await loadDashboardSummary();

    expect(mockInvoke).toHaveBeenCalledTimes(2);
  });
});
