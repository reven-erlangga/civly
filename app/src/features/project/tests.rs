use crate::features::project::service::ProjectService;
use crate::features::project::types::{
    AddProjectDocumentInput, CreateProjectInput, UpdateProjectInput, UpdateProjectDocumentInput,
};
use crate::AppState;
use sea_orm::{Database, Statement, ConnectionTrait};

async fn get_test_state() -> Option<AppState> {
    let db_url = std::env::var("DATABASE_URL")
        .unwrap_or_else(|_| "postgres://postgres:postgres@localhost:5432/civly".to_string());
    let db = Database::connect(&db_url).await.ok()?;
    let redis_client = redis::Client::open("redis://127.0.0.1:6379").ok()?;
    let cache = crate::services::redis::CacheClient::from_env();
    let db_pool = sqlx::postgres::PgPoolOptions::new()
        .max_connections(1).connect(&db_url).await.ok()?;
    let mongo_url = std::env::var("MONGO_URL")
        .unwrap_or_else(|_| "mongodb://127.0.0.1:27017".to_string());
    let mongo_client = mongodb::Client::with_uri_str(&mongo_url).await.ok()?;
    Some(AppState { db, redis_client, cache, db_pool, mongo_client })
}

async fn create_test_project(state: &AppState) -> (crate::features::project::types::Project, sea_orm::DbBackend) {
    let backend = state.db.get_database_backend();
    let project = ProjectService::create(state, CreateProjectInput {
        name: "E2E Project".to_string(), description: Some("E2E".to_string()),
        budget: 100000000.0, deadline: None, status: Some("draft".to_string()),
        priority: Some("medium".to_string()), service_provider: None,
        officer_id: None, client_id: None, procurement_type_id: None, notes: Some("test".to_string()),
    }).await.expect("CREATE");
    (project, backend)
}

// ═══════════════════════════════════════════════════════════════════════════
// PROJECT CRUD
// ═══════════════════════════════════════════════════════════════════════════

#[tokio::test]
async fn test_project_create_and_verify() {
    let Some(state) = get_test_state().await else { eprintln!("Skipping: no DB"); return; };
    let (project, backend) = create_test_project(&state).await;

    assert!(project.code.starts_with("PRJ-"));
    assert_eq!(project.name, "E2E Project");
    assert_eq!(project.status, "draft");
    assert_eq!(project.budget, 100000000.0);

    let fetched = ProjectService::get_by_id(&state, project.id).await.expect("GET");
    assert_eq!(fetched.id, project.id);

    // List contains project
    let list = ProjectService::list(&state).await.expect("LIST");
    assert!(list.iter().any(|p| p.id == project.id));

    let _ = state.db.execute(Statement::from_sql_and_values(
        backend, "DELETE FROM procurements WHERE id = $1", vec![project.id.into()],
    )).await;
    eprintln!("PASS: test_project_create_and_verify");
}

#[tokio::test]
async fn test_project_update_all_fields() {
    let Some(state) = get_test_state().await else { eprintln!("Skipping: no DB"); return; };
    let (project, backend) = create_test_project(&state).await;

    let updated = ProjectService::update(&state, project.id, UpdateProjectInput {
        name: Some("Updated Name".to_string()),
        description: Some(Some("New desc".to_string())),
        budget: Some(250000000.0),
        deadline: Some(Some(chrono::NaiveDate::from_ymd_opt(2026, 12, 31).unwrap())),
        status: Some("active".to_string()),
        priority: Some("high".to_string()),
        service_provider: Some(Some("PT. E2E".to_string())),
        officer_id: Some(None),
        client_id: Some(None),
        procurement_type_id: Some(None),
        notes: Some(Some("Updated notes".to_string())),
    }).await.expect("UPDATE");

    assert_eq!(updated.name, "Updated Name");
    assert_eq!(updated.description.as_deref(), Some("New desc"));
    assert_eq!(updated.budget, 250000000.0);
    assert_eq!(updated.status, "active");
    assert_eq!(updated.priority, "high");
    assert_eq!(updated.service_provider.as_deref(), Some("PT. E2E"));

    let _ = state.db.execute(Statement::from_sql_and_values(
        backend, "DELETE FROM procurements WHERE id = $1", vec![project.id.into()],
    )).await;
    eprintln!("PASS: test_project_update_all_fields");
}

#[tokio::test]
async fn test_project_soft_delete() {
    let Some(state) = get_test_state().await else { eprintln!("Skipping: no DB"); return; };
    let (project, backend) = create_test_project(&state).await;

    let deleted = ProjectService::delete(&state, project.id).await.expect("DELETE");
    assert!(deleted);

    // Get should fail (soft deleted)
    let result = ProjectService::get_by_id(&state, project.id).await;
    assert!(result.is_err());

    // List should not include deleted
    let list = ProjectService::list(&state).await.expect("LIST");
    assert!(!list.iter().any(|p| p.id == project.id));

    let _ = state.db.execute(Statement::from_sql_and_values(
        backend, "DELETE FROM procurements WHERE id = $1", vec![project.id.into()],
    )).await;
    eprintln!("PASS: test_project_soft_delete");
}

// ═══════════════════════════════════════════════════════════════════════════
// DOCUMENT CRUD
// ═══════════════════════════════════════════════════════════════════════════

#[tokio::test]
async fn test_document_add_list_delete() {
    let Some(state) = get_test_state().await else { eprintln!("Skipping: no DB"); return; };
    let (project, backend) = create_test_project(&state).await;

    // ADD
    let doc = ProjectService::add_document(&state, project.id, AddProjectDocumentInput {
        identity: Some("img-1".to_string()), url: "https://cdn.test/doc.pdf".to_string(),
        file_name: Some("report.pdf".to_string()), file_size: Some(204800),
        mime_type: Some("application/pdf".to_string()),
    }).await.expect("ADD DOC");
    assert_eq!(doc.file_name.as_deref(), Some("report.pdf"));
    assert!(!doc.is_pinned);

    // LIST
    let docs = ProjectService::list_documents(&state, project.id).await.expect("LIST DOCS");
    assert_eq!(docs.len(), 1);
    assert_eq!(docs[0].id, doc.id);

    // DELETE
    let deleted = ProjectService::delete_document(&state, doc.id).await.expect("DELETE DOC");
    assert!(deleted);

    let docs = ProjectService::list_documents(&state, project.id).await.expect("LIST AFTER");
    assert_eq!(docs.len(), 0);

    let _ = state.db.execute(Statement::from_sql_and_values(
        backend, "DELETE FROM procurements WHERE id = $1", vec![project.id.into()],
    )).await;
    eprintln!("PASS: test_document_add_list_delete");
}

#[tokio::test]
async fn test_document_edit_metadata() {
    let Some(state) = get_test_state().await else { eprintln!("Skipping: no DB"); return; };
    let (project, backend) = create_test_project(&state).await;

    let doc = ProjectService::add_document(&state, project.id, AddProjectDocumentInput {
        identity: Some("img-2".to_string()), url: "https://cdn.test/doc.docx".to_string(),
        file_name: Some("old_name.docx".to_string()), file_size: Some(51200),
        mime_type: Some("application/msword".to_string()),
    }).await.expect("ADD");

    // EDIT metadata
    let updated = ProjectService::update_document(&state, doc.id, UpdateProjectDocumentInput {
        file_name: Some("renamed.pdf".to_string()),
        mime_type: Some("application/pdf".to_string()),
    }).await.expect("EDIT DOC");
    assert_eq!(updated.file_name.as_deref(), Some("renamed.pdf"));
    assert_eq!(updated.mime_type.as_deref(), Some("application/pdf"));

    let _ = state.db.execute(Statement::from_sql_and_values(
        backend, "DELETE FROM procurement_documents WHERE id = $1", vec![doc.id.into()],
    )).await;
    let _ = state.db.execute(Statement::from_sql_and_values(
        backend, "DELETE FROM procurements WHERE id = $1", vec![project.id.into()],
    )).await;
    eprintln!("PASS: test_document_edit_metadata");
}

// ═══════════════════════════════════════════════════════════════════════════
// DOCUMENT PIN / UNPIN
// ═══════════════════════════════════════════════════════════════════════════

#[tokio::test]
async fn test_document_pin_unpin() {
    let Some(state) = get_test_state().await else { eprintln!("Skipping: no DB"); return; };
    let (project, backend) = create_test_project(&state).await;

    let doc = ProjectService::add_document(&state, project.id, AddProjectDocumentInput {
        identity: None, url: "https://cdn.test/pin-test.pdf".to_string(),
        file_name: Some("pin-test.pdf".to_string()), file_size: Some(1000),
        mime_type: Some("application/pdf".to_string()),
    }).await.expect("ADD");

    // Initially unpinned
    assert!(!doc.is_pinned);

    // PIN
    let pinned = ProjectService::pin_document(&state, doc.id).await.expect("PIN");
    assert!(pinned.is_pinned);

    // LIST — pinned doc should come first
    let docs = ProjectService::list_documents(&state, project.id).await.expect("LIST");
    assert_eq!(docs[0].id, doc.id, "Pinned doc should be first");
    assert!(docs[0].is_pinned);

    // UNPIN
    let unpinned = ProjectService::unpin_document(&state, doc.id).await.expect("UNPIN");
    assert!(!unpinned.is_pinned);

    let _ = state.db.execute(Statement::from_sql_and_values(
        backend, "DELETE FROM procurement_documents WHERE id = $1", vec![doc.id.into()],
    )).await;
    let _ = state.db.execute(Statement::from_sql_and_values(
        backend, "DELETE FROM procurements WHERE id = $1", vec![project.id.into()],
    )).await;
    eprintln!("PASS: test_document_pin_unpin");
}

// ═══════════════════════════════════════════════════════════════════════════
// DOCUMENT SHARE
// ═══════════════════════════════════════════════════════════════════════════

#[tokio::test]
async fn test_document_share_and_access() {
    let Some(state) = get_test_state().await else { eprintln!("Skipping: no DB"); return; };
    let (project, backend) = create_test_project(&state).await;

    let doc = ProjectService::add_document(&state, project.id, AddProjectDocumentInput {
        identity: None, url: "https://cdn.test/share-doc.pdf".to_string(),
        file_name: Some("share.pdf".to_string()), file_size: Some(500),
        mime_type: Some("application/pdf".to_string()),
    }).await.expect("ADD");

    // SHARE
    let shared = ProjectService::share_document(&state, doc.id).await.expect("SHARE");
    assert!(!shared.share_token.is_empty());
    assert!(!shared.share_url.is_empty());

    // ACCESS via share token (no auth)
    let accessed = ProjectService::get_document_by_share_token(&state, &shared.share_token)
        .await.expect("ACCESS via share token");
    assert_eq!(accessed.id, doc.id);
    assert_eq!(accessed.url, "https://cdn.test/share-doc.pdf");

    // Invalid token
    let err = ProjectService::get_document_by_share_token(&state, "invalid-token").await;
    assert!(err.is_err(), "Invalid token should error");

    let _ = state.db.execute(Statement::from_sql_and_values(
        backend, "DELETE FROM procurement_documents WHERE id = $1", vec![doc.id.into()],
    )).await;
    let _ = state.db.execute(Statement::from_sql_and_values(
        backend, "DELETE FROM procurements WHERE id = $1", vec![project.id.into()],
    )).await;
    eprintln!("PASS: test_document_share_and_access");
}

// ═══════════════════════════════════════════════════════════════════════════
// FULL WORKFLOW
// ═══════════════════════════════════════════════════════════════════════════

#[tokio::test]
async fn test_project_full_workflow() {
    let Some(state) = get_test_state().await else { eprintln!("Skipping: no DB"); return; };
    let backend = state.db.get_database_backend();

    // 1. Create project
    let project = ProjectService::create(&state, CreateProjectInput {
        name: "Full Workflow Project".to_string(), description: Some("Full E2E".to_string()),
        budget: 500000000.0, deadline: Some(chrono::NaiveDate::from_ymd_opt(2026, 12, 31).unwrap()),
        status: Some("active".to_string()), priority: Some("high".to_string()),
        service_provider: Some("PT. Full E2E".to_string()),
        officer_id: None, client_id: None, procurement_type_id: None, notes: Some("workflow".to_string()),
    }).await.expect("CREATE");
    assert_eq!(project.status, "active");

    // 2. Add 2 documents
    let doc1 = ProjectService::add_document(&state, project.id, AddProjectDocumentInput {
        identity: None, url: "https://cdn.test/doc1.pdf".to_string(),
        file_name: Some("doc1.pdf".to_string()), file_size: Some(1000),
        mime_type: Some("application/pdf".to_string()),
    }).await.expect("ADD DOC1");

    let doc2 = ProjectService::add_document(&state, project.id, AddProjectDocumentInput {
        identity: None, url: "https://cdn.test/doc2.pdf".to_string(),
        file_name: Some("doc2.pdf".to_string()), file_size: Some(2000),
        mime_type: Some("application/pdf".to_string()),
    }).await.expect("ADD DOC2");

    // 3. Pin doc2
    let pinned = ProjectService::pin_document(&state, doc2.id).await.expect("PIN DOC2");
    assert!(pinned.is_pinned);

    // 4. Share doc1
    let shared = ProjectService::share_document(&state, doc1.id).await.expect("SHARE DOC1");
    assert!(!shared.share_token.is_empty());

    // 5. Edit doc1 metadata
    let edited = ProjectService::update_document(&state, doc1.id, UpdateProjectDocumentInput {
        file_name: Some("doc1-renamed.pdf".to_string()),
        mime_type: None,
    }).await.expect("EDIT DOC1");
    assert_eq!(edited.file_name.as_deref(), Some("doc1-renamed.pdf"));

    // 6. List docs — pinned doc2 should be first
    let docs = ProjectService::list_documents(&state, project.id).await.expect("LIST DOCS");
    assert_eq!(docs.len(), 2);
    assert_eq!(docs[0].id, doc2.id, "Pinned doc first");
    assert!(docs[0].is_pinned);

    // 7. Update project status
    let updated = ProjectService::update(&state, project.id, UpdateProjectInput {
        name: None, description: None, budget: None, deadline: None,
        status: Some("completed".to_string()), priority: None,
        service_provider: None, officer_id: None, client_id: None,
        procurement_type_id: None, notes: None,
    }).await.expect("UPDATE PROJ");
    assert_eq!(updated.status, "completed");

    // 8. Verify via access shared doc
    let via_share = ProjectService::get_document_by_share_token(&state, &shared.share_token)
        .await.expect("ACCESS SHARED");
    assert_eq!(via_share.file_name.as_deref(), Some("doc1-renamed.pdf"));

    // 9. Delete doc1 (unpin doc2 first since cascade)
    ProjectService::unpin_document(&state, doc2.id).await.expect("UNPIN DOC2");
    ProjectService::delete_document(&state, doc1.id).await.expect("DEL DOC1");

    // 10. Soft delete project
    ProjectService::delete(&state, project.id).await.expect("DEL PROJ");

    // Verify deleted
    let result = ProjectService::get_by_id(&state, project.id).await;
    assert!(result.is_err());

    let _ = state.db.execute(Statement::from_sql_and_values(
        backend, "DELETE FROM procurement_documents WHERE procurement_id = $1", vec![project.id.into()],
    )).await;
    let _ = state.db.execute(Statement::from_sql_and_values(
        backend, "DELETE FROM procurements WHERE id = $1", vec![project.id.into()],
    )).await;
    eprintln!("PASS: test_project_full_workflow — 10 steps completed");
}
