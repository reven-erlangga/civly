use std::fs;
use std::path::PathBuf;

use tauri::{AppHandle, Manager, State};
use tauri_plugin_dialog::{DialogExt, FilePath};

use crate::error::CommandError;
use crate::services::local_backup_service as service;
use crate::state::app_state::AppState;

fn app_data_dir(app: &AppHandle) -> Result<PathBuf, CommandError> {
    app.path()
        .app_data_dir()
        .map_err(|e| CommandError(format!("Folder data aplikasi tidak ditemukan: {}", e)))
}

fn download_dir(app: &AppHandle) -> PathBuf {
    app.path()
        .download_dir()
        .or_else(|_| std::env::var("HOME").map(|home| PathBuf::from(home).join("Downloads")))
        .unwrap_or_else(|_| std::env::temp_dir())
}

/// Create a full local backup archive (DB + attachments + optional server
/// snapshot) in the user's Downloads folder.
#[tauri::command]
pub async fn create_local_backup(
    app: AppHandle,
    server_snapshot: Option<String>,
) -> Result<service::LocalBackupInfo, CommandError> {
    let data_dir = app_data_dir(&app)?;
    let db_path = data_dir.join("civly.db");
    let attachments_dir = data_dir.join("attachments");
    let output_dir = download_dir(&app);
    fs::create_dir_all(&output_dir)?;
    let output = service::unique_path(
        &output_dir,
        &format!(
            "civly_backup_{}.{}",
            service::timestamp_slug(),
            service::BACKUP_EXTENSION
        ),
    );

    tauri::async_runtime::spawn_blocking(move || {
        service::create_archive(
            &db_path,
            &attachments_dir,
            &output,
            server_snapshot.as_deref(),
        )
    })
    .await
    .map_err(|e| CommandError(format!("Backup gagal dijalankan: {}", e)))?
}

/// Local backup history (manual backups and automatic pre-restore safety files).
#[tauri::command]
pub fn list_local_backups(app: AppHandle) -> Result<Vec<service::LocalBackupInfo>, CommandError> {
    service::list_archives(&download_dir(&app))
}

/// Open a native picker limited to Civly `.7z` archives.
#[tauri::command]
pub async fn pick_backup_file(app: AppHandle) -> Result<Option<String>, CommandError> {
    let picked = app
        .dialog()
        .file()
        .add_filter("Civly Backup", &[service::BACKUP_EXTENSION])
        .blocking_pick_file();

    match picked {
        None => Ok(None),
        Some(FilePath::Path(path)) => Ok(Some(path.to_string_lossy().to_string())),
        Some(FilePath::Url(url)) => url
            .to_file_path()
            .map(|path| Some(path.to_string_lossy().to_string()))
            .map_err(|_| CommandError("Lokasi file backup tidak valid.".to_string())),
    }
}

/// Restore the selected archive. A safety backup is written first, then the
/// local database and attachments are replaced. The app should restart after
/// this returns.
#[tauri::command]
pub async fn restore_local_backup(
    app: AppHandle,
    state: State<'_, AppState>,
    archive_path: String,
) -> Result<service::RestoreOutcome, CommandError> {
    let data_dir = app_data_dir(&app)?;
    let db_path = data_dir.join("civly.db");
    let attachments_dir = data_dir.join("attachments");
    let output_dir = download_dir(&app);
    let db = state.db.clone();
    let archive = PathBuf::from(archive_path);

    tauri::async_runtime::spawn_blocking(move || {
        service::restore_archive(&db, &archive, &db_path, &attachments_dir, &output_dir)
    })
    .await
    .map_err(|e| CommandError(format!("Restore gagal dijalankan: {}", e)))?
}

/// Restart the app so the restored state is loaded from scratch.
#[tauri::command]
pub fn restart_app(app: AppHandle) {
    std::thread::spawn(move || {
        std::thread::sleep(std::time::Duration::from_millis(350));
        app.restart();
    });
}
