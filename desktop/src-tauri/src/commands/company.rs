use tauri::State;

use crate::error::CommandError;
use crate::models::company::{CompanyFull, CreateCompanyPayload, UpdateCompanyPayload};
use crate::models::sync::SyncItem;
use crate::state::app_state::AppState;

#[tauri::command]
pub fn create_company(
    state: State<'_, AppState>,
    payload: CreateCompanyPayload,
) -> Result<CompanyFull, CommandError> {
    state.company_service.create(payload)
}

#[tauri::command]
pub fn list_companies(
    state: State<'_, AppState>,
) -> Result<Vec<CompanyFull>, CommandError> {
    state.company_service.list()
}

#[tauri::command]
pub fn get_company(
    state: State<'_, AppState>,
    id: String,
) -> Result<Option<CompanyFull>, CommandError> {
    state.company_service.get(&id)
}

#[tauri::command]
pub fn update_company(
    state: State<'_, AppState>,
    id: String,
    payload: UpdateCompanyPayload,
) -> Result<(), CommandError> {
    state.company_service.update(&id, payload)
}

#[tauri::command]
pub fn delete_company(
    state: State<'_, AppState>,
    id: String,
) -> Result<(), CommandError> {
    state.company_service.delete(&id)
}

#[tauri::command]
pub fn mark_company_stored(
    state: State<'_, AppState>,
    id: String,
) -> Result<(), CommandError> {
    state.company_service.mark_stored(&id)
}

#[tauri::command]
pub fn save_company_sync(
    state: State<'_, AppState>,
    company: CompanyFull,
) -> Result<(), CommandError> {
    state.company_service.save_sync(company)
}

#[tauri::command]
pub fn pop_sync_queue(
    state: State<'_, AppState>,
) -> Result<Option<SyncItem>, CommandError> {
    state.db.pop_sync_queue()
}
