use crate::features::project::types::{
    AddProjectDocumentInput, CreateProjectInput, Project, ProjectDocument, 
    ShareProjectDocumentResult, UpdateProjectDocumentInput, UpdateProjectInput,
};
use crate::AppState;
use async_graphql::Result as FieldResult;
use sea_orm::{ConnectionTrait, Statement, DbBackend};
use uuid::Uuid;

pub struct ProjectService;

impl ProjectService {
    const PROJECT_COLS: &'static str =
        "id, code, name, description, budget, deadline, status::text, priority::text, service_provider, officer_id, client_id, procurement_type_id, notes, created_at, updated_at";

    const DOC_COLS: &'static str =
        "id, procurement_id, identity, url, meta, is_pinned, share_token, created_at, updated_at";

    // ── Row mapping ──────────────────────────────────────────────────────────

    fn row_to_project(row: &sea_orm::QueryResult) -> Option<Project> {
        Some(Project {
            id: row.try_get_by_index(0).ok()?,
            code: row.try_get_by_index(1).ok()?,
            name: row.try_get_by_index(2).ok()?,
            description: row.try_get_by_index(3).ok()?,
            budget: row.try_get_by_index::<f64>(4).ok().unwrap_or(0.0),
            deadline: row.try_get_by_index(5).ok()?,
            status: row.try_get_by_index(6).ok()?,
            priority: row.try_get_by_index(7).ok()?,
            service_provider: row.try_get_by_index(8).ok()?,
            officer_id: row.try_get_by_index(9).ok()?,
            client_id: row.try_get_by_index(10).ok()?,
            procurement_type_id: row.try_get_by_index(11).ok()?,
            notes: row.try_get_by_index(12).ok()?,
            created_at: row.try_get_by_index(13).ok()?,
            updated_at: row.try_get_by_index(14).ok()?,
        })
    }

    fn row_to_doc(row: &sea_orm::QueryResult) -> Option<ProjectDocument> {
        let id: uuid::Uuid = row.try_get_by_index(0).ok()?;
        let project_id: uuid::Uuid = row.try_get_by_index(1).ok()?;
        let identity: Option<String> = row.try_get_by_index(2).ok()?;
        let url: String = row.try_get_by_index(3).ok()?;
        let meta_val: serde_json::Value = row.try_get_by_index(4).ok()?;
        let is_pinned: bool = row.try_get_by_index(5).ok().unwrap_or(false);
        let share_token: Option<String> = row.try_get_by_index(6).ok()?;
        let created_at: Option<chrono::DateTime<chrono::Utc>> = row.try_get_by_index(7).ok()?;
        let updated_at: Option<chrono::DateTime<chrono::Utc>> = row.try_get_by_index(8).ok()?;

        let file_name = meta_val.get("file_name").and_then(|v| v.as_str().map(String::from));
        let file_size = meta_val.get("file_size").and_then(|v| v.as_i64());
        let mime_type = meta_val.get("mime_type").and_then(|v| v.as_str().map(String::from));

        Some(ProjectDocument { id, project_id, identity, url, file_name, file_size, mime_type, is_pinned, share_token, created_at, updated_at })
    }

    // ── Project CRUD ─────────────────────────────────────────────────────────

    pub async fn list(state: &AppState) -> FieldResult<Vec<Project>> {
        let backend = state.db.get_database_backend();
        let sql = if backend == DbBackend::Postgres {
            format!("SELECT {} FROM procurements WHERE deleted_at IS NULL ORDER BY created_at DESC", Self::PROJECT_COLS)
        } else {
            format!("SELECT {} FROM procurements ORDER BY created_at DESC", Self::PROJECT_COLS)
        };
        let rows = state.db.query_all(Statement::from_string(backend, sql)).await?;
        Ok(rows.iter().filter_map(Self::row_to_project).collect())
    }

    pub async fn get_by_id(state: &AppState, id: uuid::Uuid) -> FieldResult<Project> {
        let backend = state.db.get_database_backend();
        let stmt = Statement::from_sql_and_values(
            backend,
            format!("SELECT {} FROM procurements WHERE id = $1 AND deleted_at IS NULL", Self::PROJECT_COLS),
            vec![id.into()],
        );
        state.db.query_one(stmt).await?
            .and_then(|r| Self::row_to_project(&r))
            .ok_or_else(|| async_graphql::Error::new("Project not found"))
    }

    pub async fn create(state: &AppState, input: CreateProjectInput) -> FieldResult<Project> {
        let backend = state.db.get_database_backend();
        let id = uuid::Uuid::new_v4();
        let code = format!("PRJ-{}", &id.to_string()[..8].to_uppercase());
        let now = chrono::Utc::now();
        let status = input.status.unwrap_or_else(|| "draft".to_string());
        let priority = input.priority.unwrap_or_else(|| "medium".to_string());

        let stmt = Statement::from_sql_and_values(
            backend,
            "INSERT INTO procurements (id, code, name, description, budget, deadline, status, priority, service_provider, officer_id, client_id, procurement_type_id, notes, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5::numeric, $6, $7::procurement_status, $8::procurement_priority, $9, $10, $11, $12, $13, $14, $15)
             RETURNING id, code, name, description, budget, deadline, status::text, priority::text, service_provider, officer_id, client_id, procurement_type_id, notes, created_at, updated_at",
            vec![
                id.into(), code.into(), input.name.into(),
                input.description.into(), input.budget.to_string().into(), input.deadline.into(),
                status.into(), priority.into(), input.service_provider.into(),
                input.officer_id.into(), input.client_id.into(), input.procurement_type_id.into(),
                input.notes.into(), now.into(), now.into(),
            ],
        );
        let result = state.db.query_one(stmt).await?
            .ok_or_else(|| async_graphql::Error::new("Insert returned no rows"))?;
        Self::row_to_project(&result).ok_or_else(|| async_graphql::Error::new("Failed to map Project"))
    }

    pub async fn update(state: &AppState, id: uuid::Uuid, input: UpdateProjectInput) -> FieldResult<Project> {
        let backend = state.db.get_database_backend();
        let existing = Self::get_by_id(state, id).await?;

        let name = input.name.unwrap_or(existing.name);
        let description = flatten(input.description, existing.description);
        let budget = input.budget.unwrap_or(existing.budget);
        let deadline = flatten(input.deadline, existing.deadline);
        let status = input.status.unwrap_or(existing.status);
        let priority = input.priority.unwrap_or(existing.priority);
        let service_provider = flatten(input.service_provider, existing.service_provider);
        let officer_id = flatten(input.officer_id, existing.officer_id);
        let client_id = flatten(input.client_id, existing.client_id);
        let procurement_type_id = flatten(input.procurement_type_id, existing.procurement_type_id);
        let notes = flatten(input.notes, existing.notes);

        let stmt = Statement::from_sql_and_values(
            backend,
            "UPDATE procurements SET name=$1, description=$2, budget=$3::numeric, deadline=$4, status=$5::procurement_status, priority=$6::procurement_priority, service_provider=$7, officer_id=$8, client_id=$9, procurement_type_id=$10, notes=$11, updated_at=NOW() WHERE id=$12
             RETURNING id, code, name, description, budget, deadline, status::text, priority::text, service_provider, officer_id, client_id, procurement_type_id, notes, created_at, updated_at",
            vec![
                name.into(), description.into(), budget.to_string().into(), deadline.into(),
                status.into(), priority.into(), service_provider.into(),
                officer_id.into(), client_id.into(), procurement_type_id.into(),
                notes.into(), id.into(),
            ],
        );
        let result = state.db.query_one(stmt).await?
            .ok_or_else(|| async_graphql::Error::new("Update returned no rows"))?;
        Self::row_to_project(&result).ok_or_else(|| async_graphql::Error::new("Failed to map Project"))
    }

    pub async fn delete(state: &AppState, id: uuid::Uuid) -> FieldResult<bool> {
        let backend = state.db.get_database_backend();
        let stmt = Statement::from_sql_and_values(
            backend,
            "UPDATE procurements SET deleted_at = NOW() WHERE id = $1 AND deleted_at IS NULL",
            vec![id.into()],
        );
        state.db.execute(stmt).await?;
        Ok(true)
    }

    // ── Documents ────────────────────────────────────────────────────────────

    pub async fn list_documents(state: &AppState, project_id: uuid::Uuid) -> FieldResult<Vec<ProjectDocument>> {
        let backend = state.db.get_database_backend();
        let stmt = Statement::from_sql_and_values(
            backend,
            format!("SELECT {} FROM procurement_documents WHERE procurement_id = $1 ORDER BY is_pinned DESC, created_at DESC", Self::DOC_COLS),
            vec![project_id.into()],
        );
        let rows = state.db.query_all(stmt).await?;
        Ok(rows.iter().filter_map(Self::row_to_doc).collect())
    }

    pub async fn add_document(state: &AppState, project_id: uuid::Uuid, input: AddProjectDocumentInput) -> FieldResult<ProjectDocument> {
        let backend = state.db.get_database_backend();
        let id = uuid::Uuid::new_v4();
        let meta = serde_json::json!({
            "file_name": input.file_name,
            "file_size": input.file_size,
            "mime_type": input.mime_type,
        });
        let stmt = Statement::from_sql_and_values(
            backend,
            format!("INSERT INTO procurement_documents (id, procurement_id, identity, url, meta) VALUES ($1, $2, $3, $4, $5::jsonb) RETURNING {}", Self::DOC_COLS),
            vec![id.into(), project_id.into(), input.identity.into(), input.url.into(), meta.into()],
        );
        let result = state.db.query_one(stmt).await?
            .ok_or_else(|| async_graphql::Error::new("Insert returned no rows"))?;
        Self::row_to_doc(&result).ok_or_else(|| async_graphql::Error::new("Failed to map Document"))
    }

    pub async fn update_document(state: &AppState, id: uuid::Uuid, input: UpdateProjectDocumentInput) -> FieldResult<ProjectDocument> {
        let backend = state.db.get_database_backend();

        let fetch = Statement::from_sql_and_values(
            backend,
            format!("SELECT {} FROM procurement_documents WHERE id = $1", Self::DOC_COLS),
            vec![id.into()],
        );
        let existing = state.db.query_one(fetch).await?
            .and_then(|r| Self::row_to_doc(&r))
            .ok_or_else(|| async_graphql::Error::new("Document not found"))?;

        let mut meta = serde_json::json!({
            "file_name": input.file_name.clone().unwrap_or(existing.file_name.unwrap_or_default()),
            "mime_type": input.mime_type.clone().unwrap_or(existing.mime_type.unwrap_or_default()),
        });
        if let Some(sz) = existing.file_size {
            meta["file_size"] = serde_json::Value::Number(sz.into());
        }

        let stmt = Statement::from_sql_and_values(
            backend,
            format!("UPDATE procurement_documents SET meta = $1::jsonb, updated_at = NOW() WHERE id = $2 RETURNING {}", Self::DOC_COLS),
            vec![meta.into(), id.into()],
        );
        let result = state.db.query_one(stmt).await?
            .ok_or_else(|| async_graphql::Error::new("Update returned no rows"))?;
        Self::row_to_doc(&result).ok_or_else(|| async_graphql::Error::new("Failed to map Document"))
    }

    pub async fn delete_document(state: &AppState, id: uuid::Uuid) -> FieldResult<bool> {
        let backend = state.db.get_database_backend();
        let stmt = Statement::from_sql_and_values(
            backend,
            "DELETE FROM procurement_documents WHERE id = $1",
            vec![id.into()],
        );
        state.db.execute(stmt).await?;
        Ok(true)
    }

    // ── Pin / Unpin ─────────────────────────────────────────────────────────

    pub async fn pin_document(state: &AppState, id: uuid::Uuid) -> FieldResult<ProjectDocument> {
        let backend = state.db.get_database_backend();
        let stmt = Statement::from_sql_and_values(
            backend,
            format!("UPDATE procurement_documents SET is_pinned = TRUE, updated_at = NOW() WHERE id = $1 RETURNING {}", Self::DOC_COLS),
            vec![id.into()],
        );
        let result = state.db.query_one(stmt).await?
            .ok_or_else(|| async_graphql::Error::new("Document not found"))?;
        Self::row_to_doc(&result).ok_or_else(|| async_graphql::Error::new("Failed to map Document"))
    }

    pub async fn unpin_document(state: &AppState, id: uuid::Uuid) -> FieldResult<ProjectDocument> {
        let backend = state.db.get_database_backend();
        let stmt = Statement::from_sql_and_values(
            backend,
            format!("UPDATE procurement_documents SET is_pinned = FALSE, updated_at = NOW() WHERE id = $1 RETURNING {}", Self::DOC_COLS),
            vec![id.into()],
        );
        let result = state.db.query_one(stmt).await?
            .ok_or_else(|| async_graphql::Error::new("Document not found"))?;
        Self::row_to_doc(&result).ok_or_else(|| async_graphql::Error::new("Failed to map Document"))
    }

    // ── Share ────────────────────────────────────────────────────────────────

    pub async fn share_document(state: &AppState, id: uuid::Uuid) -> FieldResult<ShareProjectDocumentResult> {
        let backend = state.db.get_database_backend();
        let share_token = Uuid::new_v4().to_string().replace("-", "");

        let stmt = Statement::from_sql_and_values(
            backend,
            format!("UPDATE procurement_documents SET share_token = $1, updated_at = NOW() WHERE id = $2 RETURNING id, url, share_token, created_at, updated_at"),
            vec![share_token.clone().into(), id.into()],
        );
        let result = state.db.query_one(stmt).await?
            .ok_or_else(|| async_graphql::Error::new("Document not found"))?;

        let url: String = result.try_get_by_index::<String>(1).unwrap_or_default();
        let share_url = format!("{}/shared/{}", url.rsplitn(2, '/').nth(1).unwrap_or(""), share_token);

        Ok(ShareProjectDocumentResult { share_token, share_url })
    }

    pub async fn get_document_by_share_token(state: &AppState, share_token: &str) -> FieldResult<ProjectDocument> {
        let backend = state.db.get_database_backend();
        let stmt = Statement::from_sql_and_values(
            backend,
            format!("SELECT {} FROM procurement_documents WHERE share_token = $1", Self::DOC_COLS),
            vec![share_token.into()],
        );
        state.db.query_one(stmt).await?
            .and_then(|r| Self::row_to_doc(&r))
            .ok_or_else(|| async_graphql::Error::new("Shared document not found"))
    }
}

/// Helper: Option<Option<T>> → Option<T>. If inner is None, sets to NULL.
fn flatten<T>(outer: Option<Option<T>>, fallback: Option<T>) -> Option<T> {
    match outer {
        Some(Some(v)) => Some(v),
        Some(None) => None,
        None => fallback,
    }
}

#[cfg(test)]
mod tests {
    use crate::features::project::service::ProjectService;
    use crate::features::project::types::*;
    use crate::test_helpers::*;

    #[tokio::test]
    async fn test_project_crud() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        // CREATE
        let proj = ProjectService::create(&state, CreateProjectInput {
            name: "Test Project".to_string(),
            description: Some("Description".to_string()),
            budget: 100000.0,
            deadline: Some(chrono::Utc::now().date_naive()),
            status: Some("active".to_string()),
            priority: Some("high".to_string()),
            service_provider: Some("Provider".to_string()),
            officer_id: None,
            client_id: None,
            procurement_type_id: None,
            notes: Some("Notes".to_string()),
        }).await.expect("Failed to create project");
        assert_eq!(proj.name, "Test Project");
        assert!(proj.code.starts_with("PRJ-"));

        // GET BY ID
        let found = ProjectService::get_by_id(&state, proj.id).await.expect("Failed to find");
        assert_eq!(found.id, proj.id);

        // LIST
        let list = ProjectService::list(&state).await.expect("Failed to list");
        assert!(list.iter().any(|p| p.id == proj.id));

        // UPDATE
        let updated = ProjectService::update(&state, proj.id, UpdateProjectInput {
            name: Some("Updated Project".to_string()),
            description: Some(None),
            budget: Some(200000.0),
            deadline: Some(None),
            status: None,
            priority: None,
            service_provider: Some(None),
            officer_id: None,
            client_id: None,
            procurement_type_id: None,
            notes: Some(None),
        }).await.expect("Failed to update");
        assert_eq!(updated.name, "Updated Project");

        // DELETE
        let deleted = ProjectService::delete(&state, proj.id).await.expect("Failed to delete");
        assert!(deleted);

        let after_delete = ProjectService::get_by_id(&state, proj.id).await;
        assert!(after_delete.is_err());

        eprintln!("PASS: test_project_crud");
    }

    #[tokio::test]
    async fn test_project_documents() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        let proj = ProjectService::create(&state, CreateProjectInput {
            name: "Doc Test".to_string(), description: None, budget: 0.0, deadline: None,
            status: None, priority: None, service_provider: None, officer_id: None,
            client_id: None, procurement_type_id: None, notes: None,
        }).await.expect("create");

        // ADD DOCUMENT
        let doc = ProjectService::add_document(&state, proj.id, AddProjectDocumentInput {
            identity: Some("file-1".to_string()),
            url: "https://cdn.test/doc.pdf".to_string(),
            file_name: Some("doc.pdf".to_string()),
            file_size: Some(1024),
            mime_type: Some("application/pdf".to_string()),
        }).await.expect("add doc");
        assert_eq!(doc.project_id, proj.id);
        assert!(!doc.is_pinned);

        // LIST DOCUMENTS
        let docs = ProjectService::list_documents(&state, proj.id).await.expect("list");
        assert_eq!(docs.len(), 1);

        // PIN DOCUMENT
        let pinned = ProjectService::pin_document(&state, doc.id).await.expect("pin");
        assert!(pinned.is_pinned);

        // SHARE DOCUMENT
        let shared = ProjectService::share_document(&state, doc.id).await.expect("share");
        assert!(!shared.share_token.is_empty());
        assert!(!shared.share_url.is_empty());

        // GET BY SHARE TOKEN
        let by_token = ProjectService::get_document_by_share_token(&state, &shared.share_token)
            .await.expect("get by share token");
        assert_eq!(by_token.id, doc.id);

        // UNPIN DOCUMENT
        let unpinned = ProjectService::unpin_document(&state, doc.id).await.expect("unpin");
        assert!(!unpinned.is_pinned);

        // UPDATE DOCUMENT
        let updated_doc = ProjectService::update_document(&state, doc.id, UpdateProjectDocumentInput {
            file_name: Some("updated.pdf".to_string()),
            mime_type: Some("image/png".to_string()),
        }).await.expect("update doc");
        assert_eq!(updated_doc.file_name.as_deref(), Some("updated.pdf"));

        // DELETE DOCUMENT
        let deleted = ProjectService::delete_document(&state, doc.id).await.expect("delete");
        assert!(deleted);

        let docs_after = ProjectService::list_documents(&state, proj.id).await.expect("list after");
        assert!(docs_after.is_empty());

        eprintln!("PASS: test_project_documents");
    }

    #[tokio::test]
    async fn test_project_share_token_not_found() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        let err = ProjectService::get_document_by_share_token(&state, "nonexistent-token").await;
        assert!(err.is_err(), "Non-existent share token should fail");
    }
}
