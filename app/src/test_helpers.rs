/// Shared test helpers for integration tests.
///
/// All feature test files should import from here instead of duplicating
/// the `get_test_state()` function.
///
/// Usage:
/// ```ignore
/// use crate::test_helpers::*;
/// ```

use crate::AppState;
use sea_orm::ConnectionTrait;

/// Get the database URL from environment or use the Docker default.
pub fn get_db_url() -> String {
    std::env::var("DATABASE_URL")
        .unwrap_or_else(|_| "postgres://admin:admin@127.0.0.1:5432/civly".to_string())
}

/// Get the Redis URL from environment or use the Docker default.
pub fn get_redis_url() -> String {
    std::env::var("REDIS_URL")
        .unwrap_or_else(|_| "redis://127.0.0.1:6379".to_string())
}

/// Get the MongoDB URI from environment or use the Docker default.
pub fn get_mongo_uri() -> String {
    std::env::var("MONGO_URI")
        .unwrap_or_else(|_| "mongodb://admin:admin@127.0.0.1:27017".to_string())
}

/// Create a test AppState by connecting to all services.
///
/// Returns `None` if any connection fails (e.g., Docker not running),
/// allowing tests to gracefully skip.
pub async fn get_test_state() -> Option<AppState> {
    let db_url = get_db_url();

    // Try to create DB if it doesn't exist
    if let Some(pos) = db_url.rfind('/') {
        let base_url = &db_url[..pos + 1];
        let db_name = &db_url[pos + 1..];
        let admin_url = format!("{}postgres", base_url);
        if let Ok(admin_db) = sea_orm::Database::connect(&admin_url).await {
            let backend = admin_db.get_database_backend();
            let check_stmt = sea_orm::Statement::from_string(
                backend,
                format!(
                    "SELECT EXISTS(SELECT 1 FROM pg_database WHERE datname = '{}')",
                    db_name
                ),
            );
            if let Ok(Some(row)) = admin_db.query_one(check_stmt).await {
                if let Ok(exists) = row.try_get_by_index::<bool>(0) {
                    if !exists {
                        let create_stmt = sea_orm::Statement::from_string(
                            backend,
                            format!("CREATE DATABASE {}", db_name),
                        );
                        let _ = admin_db.execute(create_stmt).await;
                    }
                }
            }
        }
    }

    let db = sea_orm::Database::connect(&db_url).await.ok()?;

    // Drop check constraint that causes migration issues
    let _ = db
        .execute(sea_orm::Statement::from_string(
            db.get_database_backend(),
            "ALTER TABLE contacts DROP CONSTRAINT IF EXISTS contacts_type_check".to_owned(),
        ))
        .await;

    let redis_client = redis::Client::open(get_redis_url()).ok()?;
    let cache = crate::services::redis::CacheClient::from_env();
    let db_pool = sqlx::postgres::PgPoolOptions::new()
        .max_connections(2)
        .connect(&get_db_url())
        .await
        .ok()?;
    let mongo_client = mongodb::Client::with_uri_str(&get_mongo_uri())
        .await
        .ok()?;

    Some(AppState {
        redis_client,
        cache,
        db,
        db_pool,
        mongo_client,
    })
}

/// Run migrations on the test database.
pub async fn run_test_migrations(state: &AppState) {
    crate::run_migrations(&state.db_pool).await;
}

/// Connect to the database without creating AppState. Useful for lightweight tests.
pub async fn connect_db() -> Option<sea_orm::DatabaseConnection> {
    sea_orm::Database::connect(&get_db_url()).await.ok()
}

/// Insert a test admin user and return the AdminUser.
pub async fn insert_test_admin(
    state: &AppState,
    client_id: Option<uuid::Uuid>,
    role: &str,
) -> crate::features::procurement::auth::AdminUser {
    let id = uuid::Uuid::new_v4();
    let backend = state.db.get_database_backend();
    state.db.execute(sea_orm::Statement::from_sql_and_values(
        backend,
        "INSERT INTO admin_users (id, username, client_id, role) VALUES ($1, $2, $3, $4)",
        vec![
            id.into(),
            format!("admin-{}", uuid::Uuid::new_v4()).into(),
            Into::<sea_orm::Value>::into(client_id),
            role.into(),
        ],
    )).await.expect("Failed to insert admin user");

    crate::features::procurement::auth::AdminUser {
        id,
        username: format!("admin-{}", id),
        client_id,
        role: role.to_string(),
    }
}

/// Create a test client type and return its ID.
pub async fn create_test_client_type(state: &AppState) -> uuid::Uuid {
    use crate::features::procurement::service::ProcurementService;
    use crate::features::procurement::types::CreateClientTypeInput;

    let ct = ProcurementService::create_client_type(
        state,
        CreateClientTypeInput {
            name: format!("CT-{}", uuid::Uuid::new_v4()),
            description: None,
        },
    ).await.expect("Failed to create client type");
    ct.id
}

/// Create a test client and return its ID.
pub async fn create_test_client(state: &AppState, client_type_id: uuid::Uuid) -> uuid::Uuid {
    use crate::features::procurement::service::ProcurementService;
    use crate::features::procurement::types::CreateClientInput;

    let client = ProcurementService::create_client(
        state,
        CreateClientInput {
            name: format!("C-{}", uuid::Uuid::new_v4()),
            client_type_id: Some(client_type_id),
        },
    ).await.expect("Failed to create client");
    client.id
}

/// Clean up test data by truncating all tables.
pub async fn cleanup_tables(state: &AppState) {
    let tables = [
        "procurement_milestones", "procurement_documents", "procurement_assets",
        "procurements", "officers", "admin_users", "clients", "client_types",
        "procurement_types", "procurement_forms", "companies", "contacts",
        "identifiers", "tickets", "events", "assets", "banners", "banner_views",
        "sticky_notes", "activities", "license_keys", "refresh_tokens",
        "documents", "ticket_number_seq",
    ];

    let backend = state.db.get_database_backend();
    for table in &tables {
        let _ = state.db.execute(
            sea_orm::Statement::from_string(backend, format!("DELETE FROM {}", table)),
        ).await;
    }
}
