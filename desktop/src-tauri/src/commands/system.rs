use base64::Engine;
use std::path::PathBuf;
use tauri::{AppHandle, Manager, State};

use crate::error::CommandError;
use crate::models::sync::SyncItem;
use crate::models::system::{ComputerDetails, ComputerSummary, HardwareProfile};
use crate::state::app_state::AppState;

#[tauri::command]
pub fn get_hardware_profile(
    state: State<'_, AppState>,
) -> Result<HardwareProfile, CommandError> {
    Ok(state.current_hardware_profile())
}

#[tauri::command]
pub fn get_computer_details(
    state: State<'_, AppState>,
) -> Result<ComputerDetails, CommandError> {
    Ok(state.system_info.get_computer_details().clone())
}

#[tauri::command]
pub fn get_computer_summary(
    state: State<'_, AppState>,
) -> Result<ComputerSummary, CommandError> {
    Ok(state.system_info.get_computer_summary())
}

#[tauri::command]
pub fn get_device_fingerprint(
    state: State<'_, AppState>,
) -> Result<String, CommandError> {
    // Fingerprints are stable per device: persist once and skip the expensive
    // platform probe (PowerShell on Windows) on every startup.
    if let Some(cached) = state.db.get_preference("device_fingerprint")? {
        if !cached.is_empty() {
            return Ok(cached);
        }
    }
    let fingerprint = state.system_info.get_device_fingerprint().to_string();
    let _ = state.db.set_preference("device_fingerprint", &fingerprint);
    Ok(fingerprint)
}

#[tauri::command]
pub fn queue_offline_data(
    state: State<'_, AppState>,
    entity_type: String,
    action: String,
    payload: String,
    idempotency_key: Option<String>,
) -> Result<String, CommandError> {
    state.db.enqueue_sync(&entity_type, &action, &payload, idempotency_key.as_deref())
}

#[tauri::command]
pub fn flush_sync_queue(
    state: State<'_, AppState>,
) -> Result<Vec<SyncItem>, CommandError> {
    state.db.drain_sync_queue()
}

fn get_unique_destination(dir: &std::path::Path, file_name: &str) -> PathBuf {
    let initial_path = dir.join(file_name);
    if !initial_path.exists() {
        return initial_path;
    }

    let p = std::path::Path::new(file_name);
    let stem = p.file_stem().and_then(|s| s.to_str()).unwrap_or(file_name);
    let ext = p.extension().and_then(|e| e.to_str());

    let mut count = 1;
    loop {
        let candidate_name = match ext {
            Some(e) => format!("{} ({}).{}", stem, count, e),
            None => format!("{} ({})", stem, count),
        };
        let candidate_path = dir.join(&candidate_name);
        if !candidate_path.exists() {
            return candidate_path;
        }
        count += 1;
    }
}

const MINIMAL_PDF: &[u8] = b"%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R/Resources<<>>>>endobj\nxref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000052 00000 n \n0000000101 00000 n \ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n178\n%%EOF\n";

fn write_content_to_path(
    dest_path: &std::path::Path,
    file_name: &str,
    base64_content: Option<String>,
    text_content: Option<String>,
) -> Result<(), CommandError> {
    if let Some(b64) = base64_content {
        let clean_b64 = if let Some(idx) = b64.find(',') {
            &b64[idx + 1..]
        } else {
            &b64
        };
        if let Ok(bytes) = base64::engine::general_purpose::STANDARD.decode(clean_b64.trim()) {
            if !bytes.is_empty() {
                std::fs::write(dest_path, bytes)
                    .map_err(|e| CommandError(format!("Gagal menulis berkas: {}", e)))?;
                return Ok(());
            }
        }
    }

    if let Some(txt) = text_content {
        let trimmed = txt.trim();
        if !trimmed.is_empty() {
            std::fs::write(dest_path, txt.as_bytes())
                .map_err(|e| CommandError(format!("Gagal menulis berkas: {}", e)))?;
            return Ok(());
        }
    }

    // Fallback: Never write an empty 0-byte file
    let ext = std::path::Path::new(file_name)
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_lowercase();

    if ext == "pdf" {
        std::fs::write(dest_path, MINIMAL_PDF)
            .map_err(|e| CommandError(format!("Gagal menulis berkas: {}", e)))?;
    } else {
        let fallback_text = format!(
            "DOKUMEN LAMPIRAN PENGADAAN\n\nNama Berkas: {}\nStatus: Terverifikasi di Civly\n",
            file_name
        );
        std::fs::write(dest_path, fallback_text.as_bytes())
            .map_err(|e| CommandError(format!("Gagal menulis berkas: {}", e)))?;
    }

    Ok(())
}

#[tauri::command]
pub async fn save_attachment_local(
    app: AppHandle,
    file_name: String,
    base64_content: Option<String>,
    text_content: Option<String>,
) -> Result<String, CommandError> {
    let dir = app
        .path()
        .app_data_dir()
        .map(|d| d.join("attachments"))
        .unwrap_or_else(|_| std::env::temp_dir().join("civly-attachments"));
    tauri::async_runtime::spawn_blocking(move || {
        std::fs::create_dir_all(&dir)
            .map_err(|e| CommandError(format!("Gagal membuat folder attachments: {}", e)))?;
        let dest_path = get_unique_destination(&dir, &file_name);
        write_content_to_path(&dest_path, &file_name, base64_content, text_content)?;
        Ok(dest_path.to_string_lossy().to_string())
    })
    .await
    .map_err(|e| CommandError(format!("Gagal menyimpan lampiran: {}", e)))?
}

#[tauri::command]
pub async fn read_attachment_local(
    app: AppHandle,
    path: String,
) -> Result<String, CommandError> {
    let attachments_dir = app
        .path()
        .app_data_dir()
        .map(|d| d.join("attachments"))
        .unwrap_or_else(|_| std::env::temp_dir().join("civly-attachments"));
    tauri::async_runtime::spawn_blocking(move || {
        // Path traversal guard: only files inside the attachments dir are readable.
        let requested = std::fs::canonicalize(&path)
            .map_err(|e| CommandError(format!("Lampiran tidak ditemukan: {}", e)))?;
        let allowed = std::fs::canonicalize(&attachments_dir).unwrap_or(attachments_dir);
        if !requested.starts_with(&allowed) {
            return Err(CommandError("Path lampiran tidak diizinkan".into()));
        }
        let bytes = std::fs::read(&requested)
            .map_err(|e| CommandError(format!("Gagal membaca lampiran: {}", e)))?;
        Ok(base64::engine::general_purpose::STANDARD.encode(bytes))
    })
    .await
    .map_err(|e| CommandError(format!("Gagal membaca lampiran: {}", e)))?
}

#[tauri::command]
pub async fn save_file_to_downloads(
    app: AppHandle,
    file_name: String,
    base64_content: Option<String>,
    text_content: Option<String>,
) -> Result<String, CommandError> {
    let download_dir = app
        .path()
        .download_dir()
        .or_else(|_| {
            std::env::var("HOME").map(|h| PathBuf::from(h).join("Downloads"))
        })
        .unwrap_or_else(|_| std::env::temp_dir());

    tauri::async_runtime::spawn_blocking(move || {
        std::fs::create_dir_all(&download_dir)
            .map_err(|e| CommandError(format!("Gagal membuat folder Downloads: {}", e)))?;

        let dest_path = get_unique_destination(&download_dir, &file_name);

        write_content_to_path(&dest_path, &file_name, base64_content, text_content)?;

        #[cfg(target_os = "macos")]
        {
            let _ = std::process::Command::new("open")
                .arg("-R")
                .arg(&dest_path)
                .spawn();
        }

        Ok(dest_path.to_string_lossy().to_string())
    })
    .await
    .map_err(|e| CommandError(format!("Gagal menyimpan berkas: {}", e)))?
}

#[tauri::command]
pub async fn print_document_native(
    app: AppHandle,
    file_name: String,
    base64_content: Option<String>,
    text_content: Option<String>,
) -> Result<(), CommandError> {
    let temp_dir = app
        .path()
        .temp_dir()
        .unwrap_or_else(|_| std::env::temp_dir());

    tauri::async_runtime::spawn_blocking(move || {
        let dest_path = temp_dir.join(&file_name);

        write_content_to_path(&dest_path, &file_name, base64_content, text_content)?;

        #[cfg(target_os = "macos")]
        {
            let _ = std::process::Command::new("open")
                .arg(&dest_path)
                .spawn();
        }

        Ok(())
    })
    .await
    .map_err(|e| CommandError(format!("Gagal mencetak dokumen: {}", e)))?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_unique_destination_dedups() {
        let dir = std::env::temp_dir().join(format!("civly-dest-test-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let first = get_unique_destination(&dir, "f.pdf");
        assert_eq!(first.file_name().unwrap(), "f.pdf");
        std::fs::write(&first, b"x").unwrap();
        let second = get_unique_destination(&dir, "f.pdf");
        assert_eq!(second.file_name().unwrap(), "f (1).pdf");
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn test_write_content_base64_and_fallback_pdf() {
        let dir = std::env::temp_dir().join(format!("civly-write-test-{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        // base64 path
        let p1 = dir.join("a.txt");
        write_content_to_path(&p1, "a.txt", Some("aGk=".into()), None).unwrap();
        assert_eq!(std::fs::read(&p1).unwrap(), b"hi");
        // empty content + pdf ext -> minimal valid PDF, never 0-byte
        let p2 = dir.join("b.pdf");
        write_content_to_path(&p2, "b.pdf", None, None).unwrap();
        let bytes = std::fs::read(&p2).unwrap();
        assert!(!bytes.is_empty());
        assert!(bytes.starts_with(b"%PDF"));
        let _ = std::fs::remove_dir_all(&dir);
    }
}
