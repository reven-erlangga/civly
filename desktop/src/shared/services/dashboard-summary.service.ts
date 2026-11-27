import { invoke } from "@tauri-apps/api/core";

export interface CompanySummary {
  id: string;
  name: string;
  code?: string | null;
  status?: string | null;
  logo?: string | null;
}

export interface DashboardSummary {
  companyCount: number;
  topCompanies: CompanySummary[];
  procurementTotal: number;
  procurementActive: number;
  procurementCompleted: number;
}

let cached: DashboardSummary | null = null;
let inflight: Promise<DashboardSummary> | null = null;

/**
 * One lightweight IPC call for the dashboard. Cached for the session and
 * invalidated whenever a company/procurement mutation fires its event.
 */
export function loadDashboardSummary(
  force = false,
): Promise<DashboardSummary> {
  if (!force && cached) return Promise.resolve(cached);
  if (!force && inflight) return inflight;

  inflight = invoke<DashboardSummary>("dashboard_summary")
    .then((summary) => {
      cached = summary;
      return summary;
    })
    .finally(() => {
      inflight = null;
    });

  return inflight;
}

export function invalidateDashboardSummary(): void {
  cached = null;
}

if (typeof window !== "undefined") {
  window.addEventListener("civly:company-changed", invalidateDashboardSummary);
  window.addEventListener(
    "civly:procurement-changed",
    invalidateDashboardSummary,
  );
}
