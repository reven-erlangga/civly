use tauri::State;

use crate::error::CommandError;
use crate::models::sync::SyncItem;
use crate::models::system::ComputerDetails;
use crate::state::app_state::AppState;

#[tauri::command]
pub fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

#[tauri::command]
pub fn get_computer_details(
    state: State<'_, AppState>,
) -> Result<ComputerDetails, CommandError> {
    Ok(state.system_info.get_computer_details().clone())
}

#[tauri::command]
pub fn get_device_fingerprint(
    state: State<'_, AppState>,
) -> Result<String, CommandError> {
    Ok(state.system_info.get_device_fingerprint().to_string())
}

#[tauri::command]
pub fn queue_offline_data(
    state: State<'_, AppState>,
    entity_type: String,
    action: String,
    payload: String,
) -> Result<(), CommandError> {
    state.db.enqueue_sync(&entity_type, &action, &payload)
}

#[tauri::command]
pub fn flush_sync_queue(
    state: State<'_, AppState>,
) -> Result<Vec<SyncItem>, CommandError> {
    state.db.drain_sync_queue()
}
