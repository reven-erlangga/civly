use tauri::State;

use crate::error::CommandError;
use crate::models::procurement::{
    CreateProcurementPayload, Procurement, UpdateProcurementPayload,
};
use crate::state::app_state::AppState;

#[tauri::command]
pub fn create_procurement(
    state: State<'_, AppState>,
    payload: CreateProcurementPayload,
) -> Result<Procurement, CommandError> {
    state.procurement_service.create(payload)
}

#[tauri::command]
pub fn list_procurements(
    state: State<'_, AppState>,
) -> Result<Vec<Procurement>, CommandError> {
    state.procurement_service.list()
}

#[tauri::command]
pub fn get_procurement(
    state: State<'_, AppState>,
    id: String,
) -> Result<Option<Procurement>, CommandError> {
    state.procurement_service.get(&id)
}

#[tauri::command]
pub fn update_procurement(
    state: State<'_, AppState>,
    id: String,
    payload: UpdateProcurementPayload,
) -> Result<(), CommandError> {
    state.procurement_service.update(&id, payload)
}

#[tauri::command]
pub fn delete_procurement(
    state: State<'_, AppState>,
    id: String,
) -> Result<(), CommandError> {
    state.procurement_service.delete(&id)
}

#[tauri::command]
pub fn mark_procurement_stored(
    state: State<'_, AppState>,
    id: String,
) -> Result<(), CommandError> {
    state.procurement_service.mark_stored(&id)
}

#[tauri::command]
pub fn save_procurement_sync(
    state: State<'_, AppState>,
    procurement: Procurement,
) -> Result<(), CommandError> {
    state.procurement_service.save_sync(procurement)
}
