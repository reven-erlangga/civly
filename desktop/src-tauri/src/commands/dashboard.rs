use tauri::State;

use crate::error::CommandError;
use crate::models::dashboard::DashboardSummary;
use crate::state::app_state::AppState;

/// One lightweight call for the dashboard: counts + top companies, without
/// loading every company/procurement row into the webview.
#[tauri::command]
pub fn dashboard_summary(state: State<'_, AppState>) -> Result<DashboardSummary, CommandError> {
    let (procurement_total, procurement_active, procurement_completed) =
        state.db.procurement_stats()?;
    Ok(DashboardSummary {
        company_count: state.db.count_companies("")?,
        top_companies: state.db.list_company_summaries(5)?,
        procurement_total,
        procurement_active,
        procurement_completed,
    })
}
