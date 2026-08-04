use tauri::State;

use crate::error::CommandError;
use crate::models::event::{CreateEventPayload, Event};
use crate::state::app_state::AppState;

#[tauri::command]
pub fn save_event(
    state: State<'_, AppState>,
    payload: CreateEventPayload,
) -> Result<Event, CommandError> {
    state.db.save_event(&payload)
}

#[tauri::command]
pub fn save_event_sync(state: State<'_, AppState>, event: Event) -> Result<(), CommandError> {
    state.db.save_event_sync(&event)
}

#[tauri::command]
pub fn list_events(
    state: State<'_, AppState>,
    month: i32,
    year: i32,
) -> Result<Vec<Event>, CommandError> {
    state.db.list_events(month, year)
}

#[tauri::command]
pub fn delete_event(state: State<'_, AppState>, id: String) -> Result<(), CommandError> {
    state.db.delete_event(&id)
}

#[tauri::command]
pub fn mark_event_stored(state: State<'_, AppState>, id: String) -> Result<(), CommandError> {
    state.db.mark_event_stored(&id)
}
