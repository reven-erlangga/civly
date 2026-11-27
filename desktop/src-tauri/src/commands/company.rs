use tauri::State;

use crate::error::CommandError;
use crate::models::company::{
    CompanyFull, CompanyPage, CreateCompanyPayload, UpdateCompanyPayload,
};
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
pub fn list_companies_page(
    state: State<'_, AppState>,
    limit: Option<u32>,
    offset: Option<u32>,
    search: Option<String>,
) -> Result<CompanyPage, CommandError> {
    state
        .company_service
        .list_page(limit.unwrap_or(50).min(200), offset.unwrap_or(0), search)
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

/// Batch variant: one IPC call and one transaction for a whole remote page.
#[tauri::command]
pub fn save_companies_sync(
    state: State<'_, AppState>,
    companies: Vec<CompanyFull>,
) -> Result<(), CommandError> {
    state.db.save_companies_sync(&companies)
}

#[tauri::command]
pub fn pop_sync_queue(
    state: State<'_, AppState>,
) -> Result<Option<SyncItem>, CommandError> {
    state.db.pop_sync_queue()
}
