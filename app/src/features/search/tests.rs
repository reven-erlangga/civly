use crate::features::search::service::SearchService;
use crate::features::search::types::SearchResult;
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

#[tokio::test]
async fn test_smart_search_empty_query() {
    let Some(state) = get_test_state().await else {
        eprintln!("Skipping: no DB");
        return;
    };
    let results = SearchService::smart_search(&state, "", 5).await.unwrap();
    assert!(results.is_empty(), "Empty query should return no results");

    let results = SearchService::smart_search(&state, "a", 5).await.unwrap();
    assert!(results.is_empty(), "Too short query should return no results");
}

#[tokio::test]
async fn test_smart_search_returns_results() {
    let Some(state) = get_test_state().await else {
        eprintln!("Skipping: no DB");
        return;
    };
    let results = SearchService::smart_search(&state, "test", 5).await.unwrap();
    // Should at least not error — may be empty if no data
    for r in &results {
        assert!(!r.title.is_empty(), "Result must have a title");
        assert!(!r.category.is_empty(), "Result must have a category");
        assert!(!r.path.is_empty(), "Result must have a path");
    }
}

#[tokio::test]
async fn test_smart_search_result_structure() {
    let Some(state) = get_test_state().await else {
        eprintln!("Skipping: no DB");
        return;
    };

    // Insert a temp company
    let backend = state.db.get_database_backend();
    let co_id = uuid::Uuid::new_v4();
    let now = chrono::Utc::now();
    let _ = state.db.execute(Statement::from_sql_and_values(
        backend,
        "INSERT INTO companies (id, name, created_at, updated_at) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING",
        vec![co_id.into(), "ZSearchTestCompany".into(), now.into(), now.into()],
    )).await;

    let results = SearchService::smart_search(&state, "ZSearchTestCompany", 5).await.unwrap();
    let found = results.iter().find(|r| r.title == "ZSearchTestCompany");
    assert!(found.is_some(), "Should find the test company");

    if let Some(r) = found {
        assert_eq!(r.category, "Companies");
        assert_eq!(r.icon, "building");
        assert_eq!(r.path, "/companies");
    }

    // Cleanup
    let _ = state.db.execute(Statement::from_sql_and_values(
        backend, "DELETE FROM companies WHERE id = $1", vec![co_id.into()],
    )).await;
}

#[tokio::test]
async fn test_smart_search_limit_per_category() {
    let Some(state) = get_test_state().await else {
        eprintln!("Skipping: no DB");
        return;
    };
    let results = SearchService::smart_search(&state, "a", 5).await.unwrap();
    // Should be empty since min length is 2
    assert!(results.is_empty(), "Query 'a' (len=1) should be rejected");

    let results = SearchService::smart_search(&state, "test", 5).await.unwrap();
    assert!(results.len() <= 15, "At most 5 per category x 3 categories");
}
