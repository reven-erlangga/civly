use tauri::State;

use crate::error::CommandError;
use crate::repositories::local_db::{SyncHistoryResponse};
use crate::state::app_state::AppState;

#[tauri::command]
pub fn add_sync_history(
    state: State<'_, AppState>,
    entity_type: String,
    action: String,
    payload: String,
    status: String,
    error_message: Option<String>,
) -> Result<(), CommandError> {
    state.db.add_sync_history(&entity_type, &action, &payload, &status, error_message.as_deref())
}

#[tauri::command]
pub fn mark_sync_synced(
    state: State<'_, AppState>,
    id: i64,
) -> Result<(), CommandError> {
    state.db.mark_sync_synced(id)
}

#[tauri::command]
pub fn mark_sync_failed(
    state: State<'_, AppState>,
    id: i64,
    error_message: String,
) -> Result<(), CommandError> {
    state.db.mark_sync_failed(id, &error_message)
}
#[tauri::command]
pub fn list_sync_history(
    state: State<'_, AppState>,
    page: u32,
    limit: u32,
) -> Result<SyncHistoryResponse, CommandError> {
    state.db.list_sync_history(page, limit)
}
