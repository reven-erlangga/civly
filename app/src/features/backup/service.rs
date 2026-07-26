use super::types::{Backup, BackupStatus, DbDump};
use crate::entity::backup;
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
        let filename = format!("backup_{}.json", timestamp);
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

        let file_size = bytes.len() as i64;
        let saved = backup::ActiveModel {
            id: Set(id),
            filename: Set(filename),
            file_path: Set(file_path),
            file_size: Set(file_size),
            status: Set(BackupStatus::Success.as_str().to_string()),
            meta: Set(serde_json::json!({})),
            created_at: Set(Some(chrono::Utc::now())),
            restored_at: Set(None),
        }
        .insert(&state.db)
        .await?;

        Ok(saved.into())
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
            tickets: Self::query_table(state, "tickets")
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
        backup::ActiveModel {
            id: Set(id),
            filename: Set(filename.to_string()),
            file_path: Set(file_path.to_string()),
            file_size: Set(0),
            status: Set(BackupStatus::Failed.as_str().to_string()),
            meta: Set(meta),
            created_at: Set(Some(chrono::Utc::now())),
            restored_at: Set(None),
        }
        .insert(&state.db)
        .await?;
        Ok(())
    }

    pub async fn run_restore(state: &AppState, id: uuid::Uuid) -> FieldResult<bool> {
        let backup = backup::Entity::find_by_id(id)
            .one(&state.db)
            .await?
            .ok_or_else(|| async_graphql::Error::new("Backup not found"))?;

        if !Path::new(&backup.file_path).exists() {
            return Err(async_graphql::Error::new("Backup file not found on disk"));
        }

        let content = fs::read_to_string(&backup.file_path)
            .map_err(|e| async_graphql::Error::new(format!("Failed to read backup file: {}", e)))?;

        let dump: DbDump = serde_json::from_str(&content)
            .map_err(|e| async_graphql::Error::new(format!("Invalid backup file schema: {}", e)))?;

        let tx = state.db.begin().await?;

        // Truncate tables
        let db_backend = tx.get_database_backend();
        tx.execute(Statement::from_string(
            db_backend,
            "TRUNCATE tickets, procurements, activities, documents, events, assets, officers, companies, identifiers, contacts CASCADE".to_owned(),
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
        Self::insert_rows_from_json(&tx, "tickets", &dump.tickets).await?;

        // Update backup status to Restored
        let mut active: backup::ActiveModel = backup.into();
        active.restored_at = Set(Some(chrono::Utc::now()));
        active.status = Set(BackupStatus::Restored.as_str().to_string());
        active.update(&tx).await?;

        tx.commit().await?;

        Ok(true)
    }

    pub async fn find_all(state: &AppState) -> FieldResult<Vec<Backup>> {
        let list = backup::Entity::find()
            .order_by(backup::Column::CreatedAt, Order::Desc)
            .all(&state.db)
            .await?;
        Ok(list.into_iter().map(Into::into).collect())
    }

    pub fn start_background_worker(state: AppState) {
        rocket::tokio::spawn(async move {
            let mut interval =
                rocket::tokio::time::interval(rocket::tokio::time::Duration::from_secs(43200)); // 12 Hours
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

#[cfg(test)]
mod tests {
    use super::*;

    // Tests require a running PostgreSQL with DATABASE_URL set.
    // run_backup now expects &AppState with a valid sea_orm::DatabaseConnection.
    // Uncomment and configure as needed.
    //
    // #[rocket::async_test]
    // async fn test_backup_and_restore_flow() {
    //     use sea_orm::Database;
    //     let db_url = std::env::var("DATABASE_URL")
    //         .unwrap_or_else(|_| "postgres://postgres:postgres@localhost:5432/civly_db".to_string());
    //     let db = Database::connect(&db_url).await.unwrap();
    //     // ...
    // }
}
