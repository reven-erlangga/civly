use super::types::{Asset, UploadFileInput};
use crate::services::upload_validator::validate_upload;
use crate::AppState;
use async_graphql::Result as FieldResult;
use sea_orm::*;

pub struct UploadService;

fn row_to_asset(row: &sea_orm::QueryResult) -> Option<Asset> {
    Some(Asset {
        id: row.try_get_by_index::<uuid::Uuid>(0).ok()?,
        name: row.try_get_by_index::<String>(1).ok()?,
        file_path: row.try_get_by_index::<String>(2).ok()?,
        file_size: row.try_get_by_index::<i64>(3).ok()?,
        mime_type: row.try_get_by_index::<String>(4).ok()?,
        url: None,
        created_at: row
            .try_get_by_index::<Option<chrono::DateTime<chrono::Utc>>>(5)
            .ok()?,
        updated_at: row
            .try_get_by_index::<Option<chrono::DateTime<chrono::Utc>>>(6)
            .ok()?,
    })
}

impl UploadService {
    pub fn generate_auth() -> FieldResult<super::types::ImageKitAuth> {
        Ok(super::types::ImageKitAuth {
            token: String::new(),
            expire: 0,
            signature: String::new(),
            public_key: String::new(),
        })
    }

    pub fn compress_pdf(pdf_base64: &str) -> FieldResult<String> {
        let bytes =
            match base64::Engine::decode(&base64::engine::general_purpose::STANDARD, pdf_base64)
                .map_err(|e| async_graphql::Error::new(format!("Invalid base64: {}", e)))?
            {
                b => b,
            };

        let mut doc = lopdf::Document::load_mem(&bytes)
            .map_err(|e| async_graphql::Error::new(format!("PDF parse error: {}", e)))?;

        doc.compress();
        let mut output = Vec::new();
        doc.save_to(&mut output)
            .map_err(|e| async_graphql::Error::new(format!("PDF save error: {}", e)))?;

        Ok(base64::Engine::encode(
            &base64::engine::general_purpose::STANDARD,
            &output,
        ))
    }

    pub async fn find_by_id(state: &AppState, id: uuid::Uuid) -> FieldResult<Asset> {
        let backend = state.db.get_database_backend();
        let stmt = Statement::from_sql_and_values(
            backend,
            "SELECT id, name, file_path, file_size, mime_type, created_at, updated_at FROM assets WHERE id = $1",
            vec![id.into()],
        );
        let result = state
            .db
            .query_one(stmt)
            .await?
            .ok_or_else(|| async_graphql::Error::new("Asset not found"))?;
        row_to_asset(&result).ok_or_else(|| async_graphql::Error::new("Failed to map Asset row"))
    }

    pub async fn find_all(state: &AppState) -> FieldResult<Vec<Asset>> {
        let backend = state.db.get_database_backend();
        let stmt = Statement::from_sql_and_values(
            backend,
            "SELECT id, name, file_path, file_size, mime_type, created_at, updated_at FROM assets ORDER BY created_at DESC",
            vec![],
        );
        let results = state.db.query_all(stmt).await?;
        Ok(results.iter().filter_map(|r| row_to_asset(r)).collect())
    }

    pub async fn create_asset(
        state: &AppState,
        name: &str,
        file_path: &str,
        file_size: i64,
        mime_type: &str,
    ) -> FieldResult<Asset> {
        let id = uuid::Uuid::new_v4();
        let backend = state.db.get_database_backend();
        let stmt = Statement::from_sql_and_values(
            backend,
            "INSERT INTO assets (id, name, file_path, file_size, mime_type) VALUES ($1, $2, $3, $4, $5) RETURNING id, name, file_path, file_size, mime_type, created_at, updated_at",
            vec![
                id.into(),
                name.into(),
                file_path.into(),
                file_size.into(),
                mime_type.into(),
            ],
        );
        let result = state
            .db
            .query_one(stmt)
            .await?
            .ok_or_else(|| async_graphql::Error::new("Insert returned no rows"))?;
        row_to_asset(&result).ok_or_else(|| async_graphql::Error::new("Failed to map Asset row"))
    }

    pub async fn delete(state: &AppState, id: uuid::Uuid) -> FieldResult<bool> {
        let backend = state.db.get_database_backend();
        let stmt = Statement::from_sql_and_values(
            backend,
            "DELETE FROM assets WHERE id = $1",
            vec![id.into()],
        );
        let res = state.db.execute(stmt).await?;
        Ok(res.rows_affected() > 0)
    }

    pub async fn upload_file(state: &AppState, input: UploadFileInput) -> FieldResult<Asset> {
        let file_bytes = base64::Engine::decode(
            &base64::engine::general_purpose::STANDARD,
            &input.file_base64,
        )
        .map_err(|e| async_graphql::Error::new(format!("Invalid base64: {}", e)))?;

        // Validate file type (extension whitelist + magic bytes)
        let validation = validate_upload(&input.file_name, &file_bytes);
        if !validation.allowed {
            let reason = validation.reason.unwrap_or_else(|| "File type not allowed".into());
            return Err(async_graphql::Error::new(reason));
        }

        let ik = crate::services::imagekit::ImageKitClient::from_env();
        let resp = ik
            .upload(&file_bytes, &input.file_name, Some("assets"))
            .await
            .map_err(|e| async_graphql::Error::new(format!("ImageKit error: {}", e)))?;

        let file_size = file_bytes.len() as i64;
        let mut asset = Self::create_asset(
            state,
            &input.file_name,
            &resp.file_path,
            file_size,
            &input.mime_type,
        )
        .await?;
        // Expose the public ImageKit URL so clients can store/display it
        // (e.g. company logo) without reconstructing it from file_path.
        asset.url = Some(resp.url.clone());
        Ok(asset)
    }
}
