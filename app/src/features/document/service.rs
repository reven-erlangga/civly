use super::types::{CreateDocumentInput, Document};
use crate::services::sanitize::sanitize_html;
use crate::AppState;
use mongodb::bson::{doc, Document as BsonDocument};
use sea_orm::*;

pub trait Documentable {
    fn document_ids(&self) -> Vec<uuid::Uuid>;
}

pub struct DocumentService;

impl DocumentService {
    pub async fn create(
        state: &AppState,
        mongo_client: &mongodb::Client,
        input: CreateDocumentInput,
    ) -> Result<Document, sea_orm::DbErr> {
        let id = uuid::Uuid::new_v4();
        let now = chrono::Utc::now();

        // Sanitize user-provided fields to prevent stored XSS in document metadata
        let safe_file_name = sanitize_html(&input.file_name);
        let safe_file_path = sanitize_html(&input.file_path);
        let safe_file_url = sanitize_html(&input.file_url);
        let safe_file_type = sanitize_html(&input.file_type);

        let stmt = sea_orm::Statement::from_sql_and_values(
            sea_orm::DatabaseBackend::Postgres,
            r#"INSERT INTO documents (id, file_id, file_name, file_path, file_url, file_size, file_type, extracted_text, created_at)
               VALUES ($1, $2, $3, $4, $5, $6, $7, NULL, $8)
               RETURNING id, file_id, file_name, file_path, file_url, file_size, file_type, extracted_text, created_at"#,
            vec![
                id.into(),
                input.file_id.clone().into(),
                safe_file_name.into(),
                safe_file_path.into(),
                safe_file_url.into(),
                (input.file_size as i64).into(),
                safe_file_type.into(),
                now.into(),
            ],
        );

        let result =
            state.db.query_one(stmt).await?.ok_or_else(|| {
                sea_orm::DbErr::RecordNotFound("Insert returned no rows".to_string())
            })?;

        // Since there's no entity for documents, manually build the result
        let doc_id: uuid::Uuid = result.try_get("", "id")?;
        let file_id: Option<String> = result.try_get("", "file_id").ok();
        let file_name: String = result.try_get("", "file_name")?;
        let file_path: String = result.try_get("", "file_path")?;
        let file_url: String = result.try_get("", "file_url")?;
        let file_size: i64 = result.try_get("", "file_size")?;
        let file_type: String = result.try_get("", "file_type")?;
        let extracted_text: Option<String> = result.try_get("", "extracted_text").ok();
        let created_at: chrono::DateTime<chrono::Utc> = result.try_get("", "created_at")?;

        let doc = Document {
            id: doc_id,
            file_id,
            file_name,
            file_path,
            file_url,
            file_size,
            file_type,
            extracted_text,
            created_at: Some(created_at),
        };

        let mongo_clone = mongo_client.clone();
        let db_clone = state.db.clone();
        let doc_id = doc.id;
        let file_url = doc.file_url.clone();
        let file_id = doc.file_id.clone().unwrap_or_else(|| doc_id.to_string());
        let file_name = doc.file_name.clone();
        let file_path = doc.file_path.clone();
        let file_size = doc.file_size;
        let file_type = doc.file_type.clone();

        rocket::tokio::spawn(async move {
            if let Err(e) = Self::process_background(
                db_clone,
                mongo_clone,
                doc_id,
                file_id,
                file_name,
                file_path,
                file_url,
                file_size,
                file_type,
            )
            .await
            {
                rocket::error!(
                    "Background processing failed for document {}: {:?}",
                    doc_id,
                    e
                );
            }
        });

        Ok(doc)
    }

    pub async fn find_all_by_ids(
        state: &AppState,
        ids: &[uuid::Uuid],
    ) -> Result<Vec<Document>, sea_orm::DbErr> {
        if ids.is_empty() {
            return Ok(vec![]);
        }
        let uuid_strs: Vec<String> = ids.iter().map(|id| id.to_string()).collect();
        let array_str = format!("{{{}}}", uuid_strs.join(","));
        let stmt = sea_orm::Statement::from_sql_and_values(
            sea_orm::DatabaseBackend::Postgres,
            r#"SELECT id, file_id, file_name, file_path, file_url, file_size, file_type, extracted_text, created_at
                       FROM documents WHERE id = ANY($1::uuid[]) ORDER BY created_at DESC"#,
            vec![array_str.into()],
        );
        let results = state.db.query_all(stmt).await?;
        Ok(results
            .into_iter()
            .map(|row| {
                let id: uuid::Uuid = row.try_get("", "id").unwrap();
                let file_id: Option<String> = row.try_get("", "file_id").ok();
                let file_name: String = row.try_get("", "file_name").unwrap();
                let file_path: String = row.try_get("", "file_path").unwrap();
                let file_url: String = row.try_get("", "file_url").unwrap();
                let file_size: i64 = row.try_get("", "file_size").unwrap();
                let file_type: String = row.try_get("", "file_type").unwrap();
                let extracted_text: Option<String> = row.try_get("", "extracted_text").ok();
                let created_at: chrono::DateTime<chrono::Utc> =
                    row.try_get("", "created_at").unwrap();
                Document {
                    id,
                    file_id,
                    file_name,
                    file_path,
                    file_url,
                    file_size,
                    file_type,
                    extracted_text,
                    created_at: Some(created_at),
                }
            })
            .collect())
    }

    async fn process_background(
        db: sea_orm::DatabaseConnection,
        mongo_client: mongodb::Client,
        doc_id: uuid::Uuid,
        file_id: String,
        file_name: String,
        file_path: String,
        file_url: String,
        file_size: i64,
        file_type: String,
    ) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
        let response = reqwest::get(&file_url).await?;
        let bytes = response.bytes().await?;

        let mut extracted_text = String::new();
        if file_type.to_lowercase().contains("pdf")
            || file_url.to_lowercase().ends_with(".pdf")
            || file_name.to_lowercase().ends_with(".pdf")
        {
            if let Ok(pdf_doc) = lopdf::Document::load_mem(&bytes) {
                let pages = pdf_doc.get_pages();
                for (page_num, _) in pages.iter() {
                    if let Ok(page_text) = pdf_doc.extract_text(&[*page_num]) {
                        extracted_text.push_str(&page_text);
                        extracted_text.push('\n');
                    }
                }
            }
        }

        let extracted_opt = if extracted_text.trim().is_empty() {
            None
        } else {
            Some(extracted_text.trim().to_string())
        };

        let stmt = sea_orm::Statement::from_sql_and_values(
            sea_orm::DatabaseBackend::Postgres,
            r#"UPDATE documents SET extracted_text = $1 WHERE id = $2"#,
            vec![extracted_opt.clone().into(), doc_id.into()],
        );
        db.execute(stmt).await?;

        let db = mongo_client.database("civly");
        let collection = db.collection::<BsonDocument>("documents");

        let mongo_doc = doc! {
            "file_id": &file_id,
            "file_name": &file_name,
            "file_path": &file_path,
            "file_url": &file_url,
            "file_size": file_size as i32,
            "file_type": &file_type,
            "extracted_text": &extracted_opt,
            "created_at": chrono::Utc::now().to_rfc3339(),
        };

        use mongodb::options::UpdateOptions;
        let query = doc! { "file_id": &file_id };
        let update = doc! { "$set": mongo_doc };
        let options = UpdateOptions::builder().upsert(true).build();
        collection.update_one(query, update, options).await?;

        if let Some(ref text) = extracted_opt {
            let chunks = crate::features::chatbot::service::chunk_text(text, 500, 100);
            let chunks_collection = db.collection::<BsonDocument>("document_chunks");

            chunks_collection
                .delete_many(doc! { "file_id": &file_id }, None)
                .await?;

            for (i, chunk) in chunks.into_iter().enumerate() {
                let chunk_doc = doc! {
                    "file_id": &file_id,
                    "file_name": &file_name,
                    "chunk_index": i as i32,
                    "text": chunk,
                    "created_at": chrono::Utc::now().to_rfc3339(),
                };
                chunks_collection.insert_one(chunk_doc, None).await?;
            }
        }

        Ok(())
    }
}
