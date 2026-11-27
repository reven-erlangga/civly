use tauri::State;

use crate::error::CommandError;
use crate::models::procurement::{
    CreateProcurementPayload, Procurement, ProcurementPage, ProcurementSummary,
    UpdateProcurementPayload,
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
pub fn list_procurements_page(
    state: State<'_, AppState>,
    limit: Option<u32>,
    offset: Option<u32>,
    search: Option<String>,
    status: Option<String>,
) -> Result<ProcurementPage, CommandError> {
    state.procurement_service.list_page(
        limit.unwrap_or(48).min(200),
        offset.unwrap_or(0),
        search,
        status,
    )
}

#[tauri::command]
pub fn list_procurements_by_client(
    state: State<'_, AppState>,
    company_id: String,
    limit: Option<u32>,
) -> Result<Vec<ProcurementSummary>, CommandError> {
    state
        .db
        .list_procurements_by_client(&company_id, limit.unwrap_or(20).min(100) as i64)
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

/// Batch variant: one IPC call and one transaction for a whole remote page.
#[tauri::command]
pub fn save_procurements_sync(
    state: State<'_, AppState>,
    procurements: Vec<Procurement>,
) -> Result<(), CommandError> {
    state.db.save_procurements_sync(&procurements)
}
