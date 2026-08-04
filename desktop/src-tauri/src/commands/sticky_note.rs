use tauri::State;

use crate::error::CommandError;
use crate::models::sticky_note::{CreateStickyNotePayload, StickyNote, UpdateStickyNotePayload};
use crate::state::app_state::AppState;

#[tauri::command]
pub fn create_sticky_note(
    state: State<'_, AppState>,
    payload: CreateStickyNotePayload,
    fingerprint: String,
) -> Result<StickyNote, CommandError> {
    state.db.create_sticky_note(&payload, &fingerprint)
}

#[tauri::command]
pub fn list_sticky_notes(
    state: State<'_, AppState>,
    fingerprint: String,
) -> Result<Vec<StickyNote>, CommandError> {
    state.db.list_sticky_notes(&fingerprint)
}

#[tauri::command]
pub fn update_sticky_note(
    state: State<'_, AppState>,
    id: String,
    payload: UpdateStickyNotePayload,
) -> Result<(), CommandError> {
    state.db.update_sticky_note(&id, &payload)
}

#[tauri::command]
pub fn delete_sticky_note(
    state: State<'_, AppState>,
    id: String,
) -> Result<(), CommandError> {
    state.db.delete_sticky_note(&id)
}

#[tauri::command]
pub fn delete_all_sticky_notes(
    state: State<'_, AppState>,
    fingerprint: String,
) -> Result<(), CommandError> {
    state.db.delete_all_sticky_notes(&fingerprint)
}

#[tauri::command]
pub fn mark_sticky_note_stored(
    state: State<'_, AppState>,
    id: String,
) -> Result<(), CommandError> {
    state.db.mark_sticky_note_stored(&id)
}

#[tauri::command]
pub fn save_sticky_note_sync(
    state: State<'_, AppState>,
    note: StickyNote,
) -> Result<(), CommandError> {
    state.db.save_sticky_note_sync(&note)
}
