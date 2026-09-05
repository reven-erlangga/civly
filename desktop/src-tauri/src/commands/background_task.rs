//! Tauri commands for background task management.
//!
//! The frontend invokes these commands to register, update, and query
//! background tasks. Every mutation emits a `tray:tasks-changed` event
//! so the tray menu stays in sync.

use tauri::{AppHandle, Emitter, State};

use crate::error::CommandError;
use crate::models::background_task::{TaskId, TaskKind, TaskSnapshot};
use crate::state::app_state::AppState;

/// Start a new background task and return its id.
///
/// The tray icon and menu are updated automatically.
#[tauri::command]
pub fn start_background_task(
    app: AppHandle,
    state: State<'_, AppState>,
    kind: String,
    label: String,
) -> Result<TaskId, CommandError> {
    let task_kind = match kind.as_str() {
        "sync" => TaskKind::Sync,
        "backup" => TaskKind::Backup,
        "upload" => TaskKind::Upload,
        _ => return Err(format!("Unknown task kind: {kind}").into()),
    };

    let id = state.task_manager.start_task(task_kind, label);
    crate::tray::update_tray(&app);
    let _ = app.emit("tray:tasks-changed", state.task_manager.snapshot());
    Ok(id)
}

/// Update the progress of a running task (0.0–1.0).
#[tauri::command]
pub fn update_task_progress(
    app: AppHandle,
    state: State<'_, AppState>,
    task_id: String,
    progress: f64,
) -> Result<(), CommandError> {
    state.task_manager.set_progress(&task_id, progress);
    crate::tray::update_tray(&app);
    let _ = app.emit("tray:tasks-changed", state.task_manager.snapshot());
    Ok(())
}

/// Mark a task as completed successfully.
#[tauri::command]
pub fn complete_background_task(
    app: AppHandle,
    state: State<'_, AppState>,
    task_id: String,
) -> Result<(), CommandError> {
    state.task_manager.complete_task(&task_id);
    crate::tray::update_tray(&app);
    let _ = app.emit("tray:tasks-changed", state.task_manager.snapshot());
    Ok(())
}

/// Mark a task as failed.
#[tauri::command]
pub fn fail_background_task(
    app: AppHandle,
    state: State<'_, AppState>,
    task_id: String,
    error: String,
) -> Result<(), CommandError> {
    state.task_manager.fail_task(&task_id, &error);
    crate::tray::update_tray(&app);
    let _ = app.emit("tray:tasks-changed", state.task_manager.snapshot());
    Ok(())
}

/// Cancel a running/pending task.
#[tauri::command]
pub fn cancel_background_task(
    app: AppHandle,
    state: State<'_, AppState>,
    task_id: String,
) -> Result<(), CommandError> {
    state.task_manager.cancel_task(&task_id);
    crate::tray::update_tray(&app);
    let _ = app.emit("tray:tasks-changed", state.task_manager.snapshot());
    Ok(())
}

/// Get a snapshot of all tasks (for the frontend activity panel).
#[tauri::command]
pub fn get_task_snapshot(
    state: State<'_, AppState>,
) -> Result<TaskSnapshot, CommandError> {
    Ok(state.task_manager.snapshot())
}
