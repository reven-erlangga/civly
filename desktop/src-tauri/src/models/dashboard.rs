use serde::Serialize;

use super::company::CompanySummary;
use super::procurement::ProcurementSummary;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DashboardSummary {
    pub company_count: i64,
    pub top_companies: Vec<CompanySummary>,
    pub procurement_total: i64,
    pub procurement_active: i64,
    pub procurement_completed: i64,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalSearchResults {
    pub companies: Vec<CompanySummary>,
    pub procurements: Vec<ProcurementSummary>,
}
