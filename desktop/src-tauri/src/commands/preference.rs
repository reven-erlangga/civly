use std::collections::HashMap;
use tauri::State;

use crate::error::CommandError;
use crate::state::app_state::AppState;

#[tauri::command]
pub fn set_preference(
    state: State<'_, AppState>,
    key: String,
    value: String,
) -> Result<(), CommandError> {
    state.db.set_preference(&key, &value)
}

#[tauri::command]
pub fn get_preference(
    state: State<'_, AppState>,
    key: String,
) -> Result<Option<String>, CommandError> {
    state.db.get_preference(&key)
}

#[tauri::command]
pub fn get_all_preferences(
    state: State<'_, AppState>,
) -> Result<HashMap<String, String>, CommandError> {
    state.db.get_all_preferences()
}

#[tauri::command]
pub fn get_preferences_by_prefix(
    state: State<'_, AppState>,
    prefix: String,
) -> Result<HashMap<String, String>, CommandError> {
    state.db.get_preferences_by_prefix(&prefix)
}
