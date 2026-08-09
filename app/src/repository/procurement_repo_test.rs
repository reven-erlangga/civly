//! Tests for the ProcurementRepository query helpers.

use crate::repository::procurement_repo::ProcurementRepository;
use crate::test_helpers::*;

#[tokio::test]
async fn test_procurement_repo_queries() {
    let Some(state) = get_test_state().await else { eprintln!("SKIP"); return };
    run_test_migrations(&state).await;
    cleanup_tables(&state).await;

    // Seed a procurement (status cast to enum; no FK columns).
    use sea_orm::*;
    let backend = state.db.get_database_backend();
    let pid = uuid::Uuid::new_v4();
    state.db.execute(Statement::from_sql_and_values(
        backend,
        "INSERT INTO procurements (id, code, name, status, created_at, updated_at) VALUES ($1,$2,$3,'active'::procurement_status,NOW(),NOW())",
        vec![pid.into(), "PR-X".into(), "Query Test".into()],
    )).await.expect("seed");

    // find_by_status
    let by_status = ProcurementRepository::find_by_status(&state, "active").await.expect("by_status");
    assert!(by_status.iter().any(|p| p.id == pid));

    // find_active_all
    let active = ProcurementRepository::find_active_all(&state).await.expect("active_all");
    assert!(active.iter().any(|p| p.id == pid));

    // search by name
    let found = ProcurementRepository::search(&state, "Query").await.expect("search");
    assert!(found.iter().any(|p| p.id == pid));

    cleanup_tables(&state).await;
    eprintln!("PASS: test_procurement_repo_queries");
}
