use std::collections::BTreeMap;
use std::fs::{self, File};
use std::path::{Component, Path, PathBuf};

use rusqlite::Connection;
use serde::{Deserialize, Serialize};
use sevenz_rust::{Password, SevenZArchiveEntry, SevenZReader, SevenZWriter};

use crate::error::CommandError;
use crate::repositories::local_db::LocalDb;

pub const BACKUP_FORMAT: &str = "civly_backup";
pub const BACKUP_FORMAT_VERSION: u32 = 1;
pub const BACKUP_EXTENSION: &str = "7z";
const BACKUP_PREFIX: &str = "civly_backup_";
const SAFETY_PREFIX: &str = "civly_pre_restore_";

/// Tables whose row counts are recorded in the manifest. Missing tables are
/// simply skipped so older databases remain back-able.
const COUNTED_TABLES: &[&str] = &[
    "companies",
    "company_locations",
    "contacts",
    "company_contacts",
    "procurements",
    "events",
    "sticky_notes",
    "preferences",
];

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BackupManifest {
    pub format: String,
    pub format_version: u32,
    pub app_version: String,
    pub created_at: String,
    pub include_server: bool,
    pub counts: BTreeMap<String, i64>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalBackupInfo {
    pub path: String,
    pub file_name: String,
    pub size: i64,
    pub modified_at: String,
    pub is_safety: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RestoreOutcome {
    pub safety_backup_path: String,
    pub restored_db: bool,
    pub restored_attachments: bool,
}

/// Removes a scratch directory even when a step fails midway.
struct TempDir(PathBuf);

impl TempDir {
    fn new() -> Self {
        let path = std::env::temp_dir().join(format!("civly_backup_{}", uuid::Uuid::new_v4()));
        let _ = fs::create_dir_all(&path);
        Self(path)
    }

    /// Scratch directory on the same volume as `base`. Used by restore so the
    /// old database/attachments can be renamed (not copied) aside on Windows.
    fn beside(base: &Path) -> Self {
        let path = base.join(format!(".civly_restore_{}", uuid::Uuid::new_v4()));
        let _ = fs::create_dir_all(&path);
        Self(path)
    }

    fn path(&self) -> &Path {
        &self.0
    }
}

impl Drop for TempDir {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}

pub fn timestamp_slug() -> String {
    chrono::Local::now().format("%Y%m%d_%H%M%S").to_string()
}

/// Returns `dir/name`, appending `-1`, `-2`, ... when the file already exists.
pub fn unique_path(dir: &Path, file_name: &str) -> PathBuf {
    let candidate = dir.join(file_name);
    if !candidate.exists() {
        return candidate;
    }
    let stem = Path::new(file_name)
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("civly_backup");
    let mut index = 1;
    loop {
        let next = dir.join(format!("{}_{}.{}", stem, index, BACKUP_EXTENSION));
        if !next.exists() {
            return next;
        }
        index += 1;
    }
}

/// Snapshot the live SQLite database with `VACUUM INTO`, which is safe to run
/// while the app connection is open and includes committed WAL data.
pub fn snapshot_db(db_path: &Path, dest: &Path) -> Result<(), CommandError> {
    if dest.exists() {
        fs::remove_file(dest)?;
    }
    if let Some(parent) = dest.parent() {
        fs::create_dir_all(parent)?;
    }
    let conn = Connection::open(db_path)
        .map_err(|e| CommandError(format!("Gagal membuka database lokal: {}", e)))?;
    let escaped = dest.to_string_lossy().replace('\'', "''");
    conn.execute_batch(&format!("VACUUM INTO '{}'", escaped))
        .map_err(|e| CommandError(format!("Gagal membuat snapshot database: {}", e)))?;
    Ok(())
}

fn table_counts(snapshot: &Path) -> BTreeMap<String, i64> {
    let mut counts = BTreeMap::new();
    let Ok(conn) = Connection::open(snapshot) else {
        return counts;
    };
    for table in COUNTED_TABLES {
        let exists: i64 = conn
            .query_row(
                "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name=?1",
                [table],
                |row| row.get(0),
            )
            .unwrap_or(0);
        if exists == 0 {
            continue;
        }
        let count: i64 = conn
            .query_row(&format!("SELECT COUNT(*) FROM {}", table), [], |row| row.get(0))
            .unwrap_or(0);
        counts.insert((*table).to_string(), count);
    }
    counts
}

fn push_file(
    writer: &mut SevenZWriter<File>,
    path: &Path,
    entry_name: String,
) -> Result<(), CommandError> {
    let entry = SevenZArchiveEntry::from_path(path, entry_name);
    let file = File::open(path)
        .map_err(|e| CommandError(format!("Gagal membaca {}: {}", path.display(), e)))?;
    writer
        .push_archive_entry(entry, Some(file))
        .map_err(|e| CommandError(format!("Gagal menambahkan {} ke arsip: {}", path.display(), e)))?;
    Ok(())
}

fn push_dir(
    writer: &mut SevenZWriter<File>,
    root: &Path,
    dir: &Path,
    prefix: &str,
) -> Result<(), CommandError> {
    let entries = fs::read_dir(dir)
        .map_err(|e| CommandError(format!("Gagal membaca folder {}: {}", dir.display(), e)))?;
    for entry in entries {
        let entry = entry?;
        let path = entry.path();
        let file_type = entry.file_type()?;
        let relative = path
            .strip_prefix(root)
            .unwrap_or(&path)
            .to_string_lossy()
            .replace('\\', "/");
        let name = if prefix.is_empty() {
            relative
        } else {
            format!("{}/{}", prefix, relative)
        };
        if file_type.is_dir() {
            push_dir(writer, root, &path, prefix)?;
        } else if file_type.is_file() {
            push_file(writer, &path, name)?;
        }
    }
    Ok(())
}

fn copy_dir(src: &Path, dest: &Path) -> Result<(), CommandError> {
    fs::create_dir_all(dest)?;
    for entry in fs::read_dir(src)? {
        let entry = entry?;
        let path = entry.path();
        let file_type = entry.file_type()?;
        let target = dest.join(entry.file_name());
        if file_type.is_dir() {
            copy_dir(&path, &target)?;
        } else if file_type.is_file() {
            fs::copy(&path, &target)?;
        }
    }
    Ok(())
}

/// Build a `.7z` archive containing the DB snapshot, local attachments and an
/// optional server snapshot.
pub fn create_archive(
    db_path: &Path,
    attachments_dir: &Path,
    output_path: &Path,
    server_snapshot: Option<&str>,
) -> Result<LocalBackupInfo, CommandError> {
    if let Some(parent) = output_path.parent() {
        fs::create_dir_all(parent)?;
    }

    let work = TempDir::new();
    let snapshot = work.path().join("civly.db");
    snapshot_db(db_path, &snapshot)?;

    let include_server = server_snapshot.map(|s| !s.trim().is_empty()).unwrap_or(false);
    let manifest = BackupManifest {
        format: BACKUP_FORMAT.to_string(),
        format_version: BACKUP_FORMAT_VERSION,
        app_version: env!("CARGO_PKG_VERSION").to_string(),
        created_at: chrono::Utc::now().to_rfc3339(),
        include_server,
        counts: table_counts(&snapshot),
    };

    let manifest_path = work.path().join("manifest.json");
    let manifest_bytes = serde_json::to_vec_pretty(&manifest)
        .map_err(|e| CommandError(format!("Gagal membuat manifest backup: {}", e)))?;
    fs::write(&manifest_path, manifest_bytes)?;

    let mut server_path = None;
    if include_server {
        let server_dir = work.path().join("server");
        fs::create_dir_all(&server_dir)?;
        let path = server_dir.join("backup.json");
        fs::write(&path, server_snapshot.unwrap_or_default().as_bytes())?;
        server_path = Some(path);
    }

    let mut writer = SevenZWriter::create(output_path)
        .map_err(|e| CommandError(format!("Gagal membuat arsip 7z: {}", e)))?;

    push_file(&mut writer, &manifest_path, "manifest.json".to_string())?;
    push_file(&mut writer, &snapshot, "db/civly.db".to_string())?;
    if let Some(path) = &server_path {
        push_file(&mut writer, path, "server/backup.json".to_string())?;
    }
    if attachments_dir.exists() {
        push_dir(&mut writer, attachments_dir, attachments_dir, "attachments")?;
    }

    writer
        .finish()
        .map_err(|e| CommandError(format!("Gagal menyelesaikan arsip 7z: {}", e)))?;

    let metadata = fs::metadata(output_path)?;
    Ok(LocalBackupInfo {
        path: output_path.to_string_lossy().to_string(),
        file_name: output_path
            .file_name()
            .map(|n| n.to_string_lossy().to_string())
            .unwrap_or_default(),
        size: metadata.len() as i64,
        modified_at: metadata
            .modified()
            .ok()
            .map(|t| chrono::DateTime::<chrono::Utc>::from(t).to_rfc3339())
            .unwrap_or_else(|| chrono::Utc::now().to_rfc3339()),
        is_safety: output_path
            .file_name()
            .map(|n| n.to_string_lossy().starts_with(SAFETY_PREFIX))
            .unwrap_or(false),
    })
}

fn safe_relative_path(entry_name: &str) -> Result<PathBuf, CommandError> {
    let normalized = entry_name.replace('\\', "/");
    let mut safe = PathBuf::new();
    for component in Path::new(&normalized).components() {
        match component {
            Component::Normal(part) => safe.push(part),
            Component::CurDir => {}
            _ => {
                return Err(CommandError(format!(
                    "Arsip berisi path yang tidak diizinkan: {}",
                    entry_name
                )))
            }
        }
    }
    Ok(safe)
}

/// Extract an archive into `dest_dir`, guarding against path traversal.
pub fn extract_archive(archive_path: &Path, dest_dir: &Path) -> Result<(), CommandError> {
    fs::create_dir_all(dest_dir)?;
    let mut reader = SevenZReader::open(archive_path, Password::empty())
        .map_err(|e| CommandError(format!("Arsip backup tidak dapat dibaca: {}", e)))?;

    reader
        .for_each_entries(|entry, reader| {
            let relative = match safe_relative_path(entry.name()) {
                Ok(path) => path,
                Err(e) => return Err(sevenz_rust::Error::other(e.0)),
            };
            if relative.as_os_str().is_empty() {
                return Ok(true);
            }
            let target = dest_dir.join(&relative);
            if entry.is_directory() {
                fs::create_dir_all(&target).map_err(sevenz_rust::Error::io)?;
            } else {
                if let Some(parent) = target.parent() {
                    fs::create_dir_all(parent).map_err(sevenz_rust::Error::io)?;
                }
                let mut out = File::create(&target).map_err(sevenz_rust::Error::io)?;
                std::io::copy(reader, &mut out).map_err(sevenz_rust::Error::io)?;
            }
            Ok(true)
        })
        .map_err(|e| CommandError(format!("Gagal mengekstrak arsip backup: {}", e)))?;
    Ok(())
}

pub fn read_manifest(root: &Path) -> Result<BackupManifest, CommandError> {
    let manifest_path = root.join("manifest.json");
    let bytes = fs::read(&manifest_path).map_err(|_| {
        CommandError("Arsip backup tidak valid: manifest.json tidak ditemukan.".to_string())
    })?;
    let manifest: BackupManifest = serde_json::from_slice(&bytes)
        .map_err(|e| CommandError(format!("Manifest backup tidak valid: {}", e)))?;
    if manifest.format != BACKUP_FORMAT {
        return Err(CommandError(
            "File yang dipilih bukan arsip backup Civly.".to_string(),
        ));
    }
    if manifest.format_version > BACKUP_FORMAT_VERSION {
        return Err(CommandError(format!(
            "Arsip dibuat oleh versi Civly yang lebih baru (format {}). Perbarui aplikasi terlebih dahulu.",
            manifest.format_version
        )));
    }
    Ok(manifest)
}

pub fn list_archives(dir: &Path) -> Result<Vec<LocalBackupInfo>, CommandError> {
    if !dir.exists() {
        return Ok(Vec::new());
    }
    let mut list = Vec::new();
    for entry in fs::read_dir(dir)? {
        let entry = entry?;
        let path = entry.path();
        if !path.is_file() {
            continue;
        }
        let extension = path.extension().and_then(|e| e.to_str()).unwrap_or("");
        if !extension.eq_ignore_ascii_case(BACKUP_EXTENSION) {
            continue;
        }
        let Some(file_name) = path.file_name().and_then(|n| n.to_str()).map(str::to_string) else {
            continue;
        };
        if !file_name.starts_with(BACKUP_PREFIX) && !file_name.starts_with(SAFETY_PREFIX) {
            continue;
        }
        let metadata = entry.metadata()?;
        list.push(LocalBackupInfo {
            path: path.to_string_lossy().to_string(),
            file_name: file_name.clone(),
            size: metadata.len() as i64,
            modified_at: metadata
                .modified()
                .ok()
                .map(|t| chrono::DateTime::<chrono::Utc>::from(t).to_rfc3339())
                .unwrap_or_else(|| chrono::Utc::now().to_rfc3339()),
            is_safety: file_name.starts_with(SAFETY_PREFIX),
        });
    }
    list.sort_by(|a, b| b.modified_at.cmp(&a.modified_at));
    Ok(list)
}

fn suffix_path(db_path: &Path, suffix: &str) -> PathBuf {
    PathBuf::from(format!("{}{}", db_path.display(), suffix))
}

/// Restore a `.7z` backup over the live database and attachments. A safety
/// archive of the current data is written before anything is replaced.
pub fn restore_archive(
    db: &LocalDb,
    archive_path: &Path,
    db_path: &Path,
    attachments_dir: &Path,
    downloads_dir: &Path,
) -> Result<RestoreOutcome, CommandError> {
    if !archive_path.exists() {
        return Err(CommandError("File backup tidak ditemukan.".to_string()));
    }
    fs::create_dir_all(downloads_dir)?;

    let work_base = db_path.parent().unwrap_or_else(|| Path::new("."));
    let work = TempDir::beside(work_base);
    extract_archive(archive_path, work.path())?;
    read_manifest(work.path())?;

    let snapshot = work.path().join("db").join("civly.db");
    if !snapshot.exists() {
        return Err(CommandError(
            "Arsip backup tidak berisi database lokal (db/civly.db).".to_string(),
        ));
    }

    // Safety net: keep the current data restorable even if the restore fails.
    let safety_path = unique_path(
        downloads_dir,
        &format!("{}{}.{}", SAFETY_PREFIX, timestamp_slug(), BACKUP_EXTENSION),
    );
    let safety = create_archive(db_path, attachments_dir, &safety_path, None)?;

    db.close_connection()?;

    let db_str = db_path.to_string_lossy().to_string();
    let old_db = work.path().join("civly.db.old");
    let mut moved_old_db = false;
    if db_path.exists() {
        if let Err(e) = fs::rename(db_path, &old_db) {
            let _ = db.reopen_connection(&db_str);
            return Err(CommandError(format!(
                "Gagal menyiapkan penggantian database: {}",
                e
            )));
        }
        moved_old_db = true;
    }
    let _ = fs::remove_file(suffix_path(db_path, "-wal"));
    let _ = fs::remove_file(suffix_path(db_path, "-shm"));

    if let Err(e) = fs::copy(&snapshot, db_path) {
        if moved_old_db {
            let _ = fs::rename(&old_db, db_path);
        }
        let _ = db.reopen_connection(&db_str);
        return Err(CommandError(format!(
            "Gagal menulis database hasil restore: {}",
            e
        )));
    }

    // Replace attachments only after the DB is in place; roll the DB back if
    // the attachments step fails.
    let old_attachments = work.path().join("attachments.old");
    let mut moved_old_attachments = false;
    if attachments_dir.exists() {
        match fs::rename(attachments_dir, &old_attachments) {
            Ok(()) => moved_old_attachments = true,
            Err(e) => {
                let _ = fs::remove_file(db_path);
                if moved_old_db {
                    let _ = fs::rename(&old_db, db_path);
                }
                let _ = db.reopen_connection(&db_str);
                return Err(CommandError(format!(
                    "Gagal menyiapkan folder lampiran: {}",
                    e
                )));
            }
        }
    }

    let extracted_attachments = work.path().join("attachments");
    let attachments_result = (|| -> Result<(), CommandError> {
        fs::create_dir_all(attachments_dir)?;
        if extracted_attachments.exists() {
            copy_dir(&extracted_attachments, attachments_dir)?;
        }
        Ok(())
    })();

    if let Err(e) = attachments_result {
        let _ = fs::remove_dir_all(attachments_dir);
        if moved_old_attachments {
            let _ = fs::rename(&old_attachments, attachments_dir);
        }
        let _ = fs::remove_file(db_path);
        if moved_old_db {
            let _ = fs::rename(&old_db, db_path);
        }
        let _ = db.reopen_connection(&db_str);
        return Err(e);
    }

    // Best-effort: the data is already restored and the app is restarted right
    // after this, so a reopen failure must not turn a successful restore into
    // an error message.
    let _ = db.reopen_connection(&db_str);

    Ok(RestoreOutcome {
        safety_backup_path: safety.path,
        restored_db: true,
        restored_attachments: true,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn scratch_dir(tag: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "civly_test_{}_{}",
            tag,
            uuid::Uuid::new_v4()
        ));
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    fn seed_db(path: &Path) {
        let conn = Connection::open(path).unwrap();
        conn.execute_batch(
            "CREATE TABLE companies (id TEXT PRIMARY KEY, name TEXT);
             INSERT INTO companies (id, name) VALUES ('c1', 'Civly');",
        )
        .unwrap();
    }

    #[test]
    fn archive_roundtrip_keeps_db_and_attachments() {
        let root = scratch_dir("roundtrip");
        let db_path = root.join("civly.db");
        seed_db(&db_path);
        let attachments = root.join("attachments");
        fs::create_dir_all(attachments.join("docs")).unwrap();
        fs::write(attachments.join("docs").join("note.txt"), b"hello").unwrap();

        let archive = root.join("civly_backup_test.7z");
        let info = create_archive(&db_path, &attachments, &archive, Some("{\"server\":true}"))
            .unwrap();
        assert!(info.size > 0);
        assert!(archive.exists());

        let out = root.join("out");
        extract_archive(&archive, &out).unwrap();
        let manifest = read_manifest(&out).unwrap();
        assert_eq!(manifest.format, BACKUP_FORMAT);
        assert!(manifest.include_server);
        assert_eq!(manifest.counts.get("companies"), Some(&1));
        assert!(out.join("db").join("civly.db").exists());
        assert_eq!(
            fs::read_to_string(out.join("attachments").join("docs").join("note.txt")).unwrap(),
            "hello"
        );
        assert!(out.join("server").join("backup.json").exists());

        let _ = fs::remove_dir_all(root);
    }

    #[test]
    fn extract_rejects_path_traversal() {
        let root = scratch_dir("traversal");
        let payload = root.join("payload.txt");
        fs::write(&payload, b"evil").unwrap();
        let archive = root.join("civly_backup_evil.7z");
        {
            let mut writer = SevenZWriter::create(&archive).unwrap();
            push_file(&mut writer, &payload, "../evil.txt".to_string()).unwrap();
            writer.finish().unwrap();
        }

        let out = root.join("out");
        let result = extract_archive(&archive, &out);
        assert!(result.is_err());
        assert!(!root.join("evil.txt").exists());

        let _ = fs::remove_dir_all(root);
    }

    #[test]
    fn restore_replaces_database_and_attachments() {
        let root = scratch_dir("restore");
        let live_db = root.join("civly.db");
        seed_db(&live_db);
        let local_db = LocalDb::open(live_db.to_str().unwrap());

        let source_db = root.join("source.db");
        seed_db(&source_db);
        {
            let conn = Connection::open(&source_db).unwrap();
            conn.execute("UPDATE companies SET name = 'Restored' WHERE id = 'c1'", [])
                .unwrap();
        }
        let source_attachments = root.join("source-attachments");
        fs::create_dir_all(source_attachments.join("docs")).unwrap();
        fs::write(source_attachments.join("docs").join("restored.txt"), b"new").unwrap();

        let archive = root.join("civly_backup_restore.7z");
        create_archive(&source_db, &source_attachments, &archive, None).unwrap();

        let live_attachments = root.join("attachments");
        fs::create_dir_all(&live_attachments).unwrap();
        fs::write(live_attachments.join("old.txt"), b"old").unwrap();
        let downloads = root.join("downloads");

        let outcome = restore_archive(
            &local_db,
            &archive,
            &live_db,
            &live_attachments,
            &downloads,
        )
        .unwrap();

        assert!(outcome.restored_db);
        assert!(outcome.restored_attachments);
        assert!(Path::new(&outcome.safety_backup_path).exists());
        let name: String = local_db
            .conn
            .lock()
            .unwrap()
            .query_row("SELECT name FROM companies WHERE id = 'c1'", [], |row| {
                row.get(0)
            })
            .unwrap();
        assert_eq!(name, "Restored");
        assert!(live_attachments.join("docs").join("restored.txt").exists());
        assert!(!live_attachments.join("old.txt").exists());

        let _ = fs::remove_dir_all(root);
    }

    #[test]
    fn list_archives_only_matches_backup_files() {
        let root = scratch_dir("list");
        fs::write(root.join("civly_backup_20260101_000000.7z"), b"x").unwrap();
        fs::write(root.join("civly_pre_restore_20260101_000000.7z"), b"x").unwrap();
        fs::write(root.join("random.7z"), b"x").unwrap();
        fs::write(root.join("civly_backup.txt"), b"x").unwrap();

        let list = list_archives(&root).unwrap();
        assert_eq!(list.len(), 2);
        assert!(list.iter().any(|item| item.is_safety));

        let _ = fs::remove_dir_all(root);
    }
}
