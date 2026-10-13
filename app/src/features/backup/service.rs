use super::types::{Backup, BackupStatus, DbDump};
use crate::services::imagekit::ImageKitClient;
use crate::AppState;
use async_graphql::Result as FieldResult;
use sea_orm::*;
use std::fs;
use std::path::Path;

pub struct BackupService;

impl BackupService {
    async fn query_table(
        state: &AppState,
        table_name: &str,
    ) -> Result<Vec<serde_json::Value>, sea_orm::DbErr> {
        let db_backend = state.db.get_database_backend();
        let query_str = format!("SELECT to_jsonb(t) FROM {} t", table_name);
        let rows = state
            .db
            .query_all(Statement::from_string(db_backend, query_str))
            .await?;
        let mut values = Vec::new();
        for row in rows {
            let val: serde_json::Value = row
                .try_get_by_index::<serde_json::Value>(0)
                .unwrap_or(serde_json::Value::Null);
            values.push(val);
        }
        Ok(values)
    }

    async fn insert_rows_from_json(
        tx: &DatabaseTransaction,
        table_name: &str,
        rows: &[serde_json::Value],
    ) -> Result<(), sea_orm::DbErr> {
        let db_backend = tx.get_database_backend();
        for row in rows {
            let query_str = format!(
                "INSERT INTO {} SELECT * FROM jsonb_populate_record(NULL::{}, $1)",
                table_name, table_name
            );
            let stmt = Statement::from_sql_and_values(db_backend, query_str, [row.clone().into()]);
            tx.execute(stmt).await?;
        }
        Ok(())
    }

    pub async fn run_backup(state: &AppState) -> FieldResult<Backup> {
        let id = uuid::Uuid::new_v4();
        let timestamp = chrono::Utc::now().format("%Y%m%d_%H%M%S");
        // Include the id so concurrent backups never collide on the same filename.
        let filename = format!("backup_{}_{}.json", id, timestamp);
        #[allow(deprecated)]
        let dir_path = std::env::var("CARGO_MANIFEST_DIR")
            .map(|p| format!("{}/backups", p.replace('\\', "/")))
            .unwrap_or_else(|_| "./backups".to_string());
        let file_path = format!("{}/{}", dir_path, filename);

        // Ensure directory exists
        if let Err(e) = fs::create_dir_all(&dir_path) {
            let err_msg = format!("Failed to create backups directory: {}", e);
            Self::log_failed_backup(state, id, &filename, &file_path, &err_msg).await?;
            return Err(async_graphql::Error::new(err_msg));
        }

        // Export tables
        let dump = match Self::export_all_tables(state).await {
            Ok(d) => d,
            Err(e) => {
                let err_msg = format!("Failed to export tables: {}", e);
                Self::log_failed_backup(state, id, &filename, &file_path, &err_msg).await?;
                return Err(async_graphql::Error::new(err_msg));
            }
        };

        // Serialize and save
        let bytes = match serde_json::to_vec(&dump) {
            Ok(b) => b,
            Err(e) => {
                let err_msg = format!("Failed to serialize dump: {}", e);
                Self::log_failed_backup(state, id, &filename, &file_path, &err_msg).await?;
                return Err(async_graphql::Error::new(err_msg));
            }
        };

        if let Err(e) = fs::write(&file_path, &bytes) {
            let err_msg = format!("Failed to write backup file: {}", e);
            Self::log_failed_backup(state, id, &filename, &file_path, &err_msg).await?;
            return Err(async_graphql::Error::new(err_msg));
        }

        // Upload to ImageKit remote storage (best-effort). When ImageKit is not
        // configured, the backup still succeeds as local-only.
        let imagekit = ImageKitClient::from_env();
        let mut meta = serde_json::json!({});
        let mut remote_url: Option<String> = None;
        if !imagekit.public_key.is_empty() {
            match imagekit
                .upload(&bytes, &filename, Some("backups"))
                .await
            {
                Ok(uploaded) => {
                    remote_url = Some(uploaded.url);
                    meta = serde_json::json!({
                        "fileId": uploaded.file_id,
                        "remote": true,
                    });
                }
                Err(e) => {
                    rocket::warn!("ImageKit upload failed for backup {}: {}", id, e);
                    meta = serde_json::json!({
                        "remote": false,
                        "uploadError": e.to_string(),
                    });
                }
            }
        } else {
            rocket::info!(
                "ImageKit not configured; keeping backup {} local-only",
                id
            );
        }

        let file_size = bytes.len() as i64;
        // status column is the Postgres enum `backup_status`, so cast the string value.
        let backend = state.db.get_database_backend();
        state
            .db
            .execute(Statement::from_sql_and_values(
                backend,
                "INSERT INTO backups (id, filename, file_path, file_size, status, meta, remote_url, created_at, restored_at)
                 VALUES ($1, $2, $3, $4, $5::backup_status, $6, $7, $8, NULL)",
                vec![
                    id.into(),
                    filename.clone().into(),
                    file_path.clone().into(),
                    file_size.into(),
                    BackupStatus::Success.as_str().into(),
                    meta.clone().into(),
                    remote_url.clone().into(),
                    chrono::Utc::now().into(),
                ],
            ))
            .await?;

        Ok(Backup {
            id,
            filename,
            file_path,
            file_size,
            status: BackupStatus::Success,
            meta,
            remote_url,
            created_at: Some(chrono::Utc::now()),
            restored_at: None,
        })
    }

    async fn export_all_tables(state: &AppState) -> Result<DbDump, sea_orm::DbErr> {
        Ok(DbDump {
            contacts: Self::query_table(state, "contacts")
                .await
                .unwrap_or_default(),
            identifiers: Self::query_table(state, "identifiers")
                .await
                .unwrap_or_default(),
            companies: Self::query_table(state, "companies")
                .await
                .unwrap_or_default(),
            officers: Self::query_table(state, "officers")
                .await
                .unwrap_or_default(),
            assets: Self::query_table(state, "assets").await.unwrap_or_default(),
            events: Self::query_table(state, "events").await.unwrap_or_default(),
            documents: Self::query_table(state, "documents")
                .await
                .unwrap_or_default(),
            activities: Self::query_table(state, "activities")
                .await
                .unwrap_or_default(),
            procurements: Self::query_table(state, "procurements")
                .await
                .unwrap_or_default(),
            banners: Self::query_table(state, "banners")
                .await
                .unwrap_or_default(),
            banner_views: Self::query_table(state, "banner_views")
                .await
                .unwrap_or_default(),
        })
    }

    async fn log_failed_backup(
        state: &AppState,
        id: uuid::Uuid,
        filename: &str,
        file_path: &str,
        err_msg: &str,
    ) -> Result<(), sea_orm::DbErr> {
        let meta = serde_json::json!({
            "error": {
                "message": err_msg,
                "timestamp": chrono::Utc::now().to_rfc3339()
            }
        });
        let backend = state.db.get_database_backend();
        state
            .db
            .execute(Statement::from_sql_and_values(
                backend,
                "INSERT INTO backups (id, filename, file_path, file_size, status, meta, created_at, restored_at)
                 VALUES ($1, $2, $3, $4, $5::backup_status, $6, $7, NULL)",
                vec![
                    id.into(),
                    filename.to_string().into(),
                    file_path.to_string().into(),
                    0i64.into(),
                    BackupStatus::Failed.as_str().into(),
                    meta.into(),
                    chrono::Utc::now().into(),
                ],
            ))
            .await?;
        Ok(())
    }

    pub async fn run_restore(state: &AppState, id: uuid::Uuid) -> FieldResult<bool> {
        let backup = Self::find_by_id(state, id)
            .await?
            .ok_or_else(|| async_graphql::Error::new("Backup not found"))?;

        let content = if Path::new(&backup.file_path).exists() {
            fs::read_to_string(&backup.file_path).map_err(|e| {
                async_graphql::Error::new(format!("Failed to read backup file: {}", e))
            })?
        } else if let Some(remote_url) = &backup.remote_url {
            // Local file is gone; fetch the backup from ImageKit remote storage.
            let imagekit = ImageKitClient::from_env();
            let bytes = imagekit
                .download(remote_url)
                .await
                .map_err(|e| async_graphql::Error::new(format!("Failed to download remote backup: {}", e)))?;
            String::from_utf8(bytes).map_err(|e| {
                async_graphql::Error::new(format!("Remote backup is not valid UTF-8: {}", e))
            })?
        } else {
            return Err(async_graphql::Error::new("Backup file not found on disk"));
        };

        let dump: DbDump = serde_json::from_str(&content)
            .map_err(|e| async_graphql::Error::new(format!("Invalid backup file schema: {}", e)))?;

        let tx = state.db.begin().await?;

        // Truncate tables
        let db_backend = tx.get_database_backend();
        tx.execute(Statement::from_string(
            db_backend,
            "TRUNCATE procurements, activities, documents, events, assets, officers, companies, identifiers, contacts, banner_views, banners CASCADE".to_owned(),
        ))
        .await?;

        // Insert in topological order
        Self::insert_rows_from_json(&tx, "contacts", &dump.contacts).await?;
        Self::insert_rows_from_json(&tx, "identifiers", &dump.identifiers).await?;
        Self::insert_rows_from_json(&tx, "companies", &dump.companies).await?;
        Self::insert_rows_from_json(&tx, "officers", &dump.officers).await?;
        Self::insert_rows_from_json(&tx, "assets", &dump.assets).await?;
        Self::insert_rows_from_json(&tx, "events", &dump.events).await?;
        Self::insert_rows_from_json(&tx, "documents", &dump.documents).await?;
        Self::insert_rows_from_json(&tx, "activities", &dump.activities).await?;
        Self::insert_rows_from_json(&tx, "procurements", &dump.procurements).await?;
        Self::insert_rows_from_json(&tx, "banners", &dump.banners).await?;
        Self::insert_rows_from_json(&tx, "banner_views", &dump.banner_views).await?;

        // Update backup status to Restored (cast to the backup_status enum).
        let backend = tx.get_database_backend();
        tx.execute(Statement::from_sql_and_values(
            backend,
            "UPDATE backups SET restored_at = $1, status = $2::backup_status WHERE id = $3",
            vec![
                chrono::Utc::now().into(),
                BackupStatus::Restored.as_str().into(),
                backup.id.into(),
            ],
        ))
        .await?;

        tx.commit().await?;

        Ok(true)
    }

    /// Fetch a single backup by id, casting the status enum to text for decoding.
    async fn find_by_id(state: &AppState, id: uuid::Uuid) -> Result<Option<Backup>, sea_orm::DbErr> {
        let backend = state.db.get_database_backend();
        let stmt = Statement::from_sql_and_values(
            backend,
            "SELECT id, filename, file_path, file_size, status::text, meta, remote_url, created_at, restored_at
             FROM backups WHERE id = $1",
            vec![id.into()],
        );
        let row = state.db.query_one(stmt).await?;
        match row {
            Some(r) => {
                let status_raw: String = r
                    .try_get_by_index(4)
                    .unwrap_or_else(|_| "failed".to_string());
                Ok(Some(Backup {
                    id: r.try_get_by_index(0)?,
                    filename: r.try_get_by_index(1)?,
                    file_path: r.try_get_by_index(2)?,
                    file_size: r.try_get_by_index(3)?,
                    status: BackupStatus::from_str(&status_raw).unwrap_or(BackupStatus::Failed),
                    meta: r.try_get_by_index(5)?,
                    remote_url: r.try_get_by_index(6)?,
                    created_at: r.try_get_by_index(7)?,
                    restored_at: r.try_get_by_index(8)?,
                }))
            }
            None => Ok(None),
        }
    }

    pub async fn find_all(state: &AppState) -> FieldResult<Vec<Backup>> {
        let backend = state.db.get_database_backend();
        let stmt = Statement::from_string(
            backend,
            "SELECT id, filename, file_path, file_size, status::text, meta, remote_url, created_at, restored_at
             FROM backups ORDER BY created_at DESC".to_owned(),
        );
        let rows = state.db.query_all(stmt).await?;
        let mut list = Vec::with_capacity(rows.len());
        for r in rows {
            let status_raw: String = r
                .try_get_by_index(4)
                .unwrap_or_else(|_| "failed".to_string());
            list.push(Backup {
                id: r.try_get_by_index(0)?,
                filename: r.try_get_by_index(1)?,
                file_path: r.try_get_by_index(2)?,
                file_size: r.try_get_by_index(3)?,
                status: BackupStatus::from_str(&status_raw).unwrap_or(BackupStatus::Failed),
                meta: r.try_get_by_index(5)?,
                remote_url: r.try_get_by_index(6)?,
                created_at: r.try_get_by_index(7)?,
                restored_at: r.try_get_by_index(8)?,
            });
        }
        Ok(list)
    }

    /// Delete a backup from local disk, remote ImageKit storage, and the DB.
    pub async fn delete_backup(state: &AppState, id: uuid::Uuid) -> FieldResult<bool> {
        let backup = Self::find_by_id(state, id)
            .await?
            .ok_or_else(|| async_graphql::Error::new("Backup not found"))?;

        // Remove remote file from ImageKit (best-effort) if one exists.
        if let Some(file_id) = backup.meta.get("fileId").and_then(|v| v.as_str()) {
            let imagekit = ImageKitClient::from_env();
            if let Err(e) = imagekit.delete(file_id).await {
                rocket::warn!("Failed to delete remote backup {}: {}", id, e);
            }
        }

        // Remove the local file if present.
        if Path::new(&backup.file_path).exists() {
            let _ = fs::remove_file(&backup.file_path);
        }

        // Delete the DB record.
        let backend = state.db.get_database_backend();
        state
            .db
            .execute(Statement::from_sql_and_values(
                backend,
                "DELETE FROM backups WHERE id = $1",
                vec![id.into()],
            ))
            .await?;

        Ok(true)
    }

    pub fn start_background_worker(state: AppState) {
        Self::start_background_worker_with_interval(
            state,
            rocket::tokio::time::Duration::from_secs(43200), // 12 Hours
        );
    }

    /// Worker loop with an injectable interval — the 12h default is unusable
    /// in tests, which pass a small duration instead.
    pub fn start_background_worker_with_interval(
        state: AppState,
        interval_duration: rocket::tokio::time::Duration,
    ) {
        // Only spawn when a tokio runtime is active (e.g. normal launch). In
        // tests that build the rocket via the blocking local client there is
        // no ambient runtime, so we skip the worker to avoid a panic.
        if tokio::runtime::Handle::try_current().is_err() {
            return;
        }
        rocket::tokio::spawn(async move {
            let mut interval = rocket::tokio::time::interval(interval_duration);
            interval.tick().await; // skip first tick
            loop {
                interval.tick().await;
                rocket::info!("Starting background database backup...");
                if let Err(e) = Self::run_backup(&state).await {
                    rocket::error!("Background backup failed: {:?}", e);
                }
            }
        });
    }
}
