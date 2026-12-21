use tauri::State;

use crate::error::CommandError;
use crate::models::dashboard::LocalSearchResults;
use crate::state::app_state::AppState;

/// Local (SQLite) search used by the command palette. Keeps the webview from
/// holding the full company/procurement tables in memory.
#[tauri::command]
pub fn local_search(
    state: State<'_, AppState>,
    query: String,
    limit: Option<u32>,
) -> Result<LocalSearchResults, CommandError> {
    let limit = limit.unwrap_or(5).min(20) as i64;
    Ok(LocalSearchResults {
        companies: state.db.search_companies(&query, limit)?,
        procurements: state.db.search_procurements(&query, limit)?,
    })
}

#[tauri::command]
pub fn local_content_search(
    state: State<'_, AppState>,
    query: String,
    limit: Option<u32>,
) -> Result<Vec<crate::repositories::local_db::LocalContentHit>, CommandError> {
    state.db.search_local_content(&query, limit.unwrap_or(5))
}
