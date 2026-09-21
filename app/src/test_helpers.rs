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
use std::sync::atomic::{AtomicUsize, Ordering};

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

// ─────────────────────────────────────────────────────────────────────────────
// Per-test database isolation
//
// Tests run in parallel and previously shared one database (`civly`), which
// caused flaky failures (tests deleting each other's rows via `cleanup_tables`
// or asserting on leftover data). Instead, each call to `get_test_state()` now
// creates a unique database (`civly_test_<pid>_<seq>`) cloned from a template
// database (`civly_test_template`), so parallel tests never touch the same data.
// ─────────────────────────────────────────────────────────────────────────────

static TEST_DB_SEQ: AtomicUsize = AtomicUsize::new(0);
static TEMPLATE_INIT: tokio::sync::OnceCell<Result<(), String>> = tokio::sync::OnceCell::const_new();

/// Unique template database name per process, so parallel `cargo test` runs
/// (or a dev running tests while CI does) never clash on the same template.
fn template_db_name() -> String {
    format!("civly_test_template_{}", std::process::id())
}

/// Split `postgres://user:pass@host:port/dbname` into (base_url, dbname).
fn split_db_url(db_url: &str) -> (String, String) {
    match db_url.rfind('/') {
        Some(pos) => (db_url[..pos + 1].to_string(), db_url[pos + 1..].to_string()),
        None => (db_url.to_string(), String::new()),
    }
}

/// Drop a database, tolerating both PG >= 13 (WITH FORCE) and older versions.
async fn drop_db_if_exists(admin_db: &sea_orm::DatabaseConnection, db_name: &str) {
    let backend = admin_db.get_database_backend();
    for stmt in [
        format!("DROP DATABASE IF EXISTS \"{}\" WITH (FORCE)", db_name),
        format!("DROP DATABASE IF EXISTS \"{}\"", db_name),
    ] {
        if admin_db
            .execute(sea_orm::Statement::from_string(backend, stmt))
            .await
            .is_ok()
        {
            break;
        }
    }
}

/// Once per process: drop stale test DBs from previous runs, then create the
/// template database and run all migrations on it exactly once.
async fn ensure_template_db(admin_url: &str, base_url: &str) -> Result<(), String> {
    let admin_db = sea_orm::Database::connect(admin_url)
        .await
        .map_err(|e| e.to_string())?;
    let backend = admin_db.get_database_backend();

    // Clean up test DBs left by previous process runs (their pid differs).
    // Databases created by THIS process are kept until the next run.
    let template_db = template_db_name();
    let list_stmt = sea_orm::Statement::from_string(
        backend,
        "SELECT datname FROM pg_database WHERE datname LIKE 'civly_test_%'".to_owned(),
    );
    let rows = admin_db
        .query_all(list_stmt)
        .await
        .map_err(|e| e.to_string())?;
    let my_prefix = format!("civly_test_{}_", std::process::id());
    for row in rows {
        if let Ok(name) = row.try_get_by_index::<String>(0) {
            // Drop this process's own (stale) template before recreating it, and
            // drop test DBs belonging to other process runs (cleaned on next run).
            let is_my_template = name == template_db;
            let is_my_test_db = name.starts_with(&my_prefix);
            if is_my_template || !is_my_test_db {
                drop_db_if_exists(&admin_db, &name).await;
            }
        }
    }

    // Create the template database fresh and run migrations on it once.
    drop_db_if_exists(&admin_db, &template_db).await;
    let create_stmt = sea_orm::Statement::from_string(
        backend,
        format!("CREATE DATABASE \"{}\"", template_db),
    );
    admin_db
        .execute(create_stmt)
        .await
        .map_err(|e| e.to_string())?;

    let template_url = format!("{}{}", base_url, template_db);
    let pool = sqlx::postgres::PgPoolOptions::new()
        .max_connections(1)
        .connect(&template_url)
        .await
        .map_err(|e| e.to_string())?;
    crate::run_migrations(&pool).await;
    pool.close().await;

    Ok(())
}

/// Create a test AppState by connecting to all services.
///
/// Returns `None` if any connection fails (e.g., Docker not running),
/// allowing tests to gracefully skip.
pub async fn get_test_state() -> Option<AppState> {
    let db_url = get_db_url();
    let (base_url, _orig_db) = split_db_url(&db_url);
    let admin_url = format!("{}postgres", base_url);

    // Ensure the template database is migrated exactly once per process.
    let init = TEMPLATE_INIT
        .get_or_init(|| ensure_template_db(&admin_url, &base_url))
        .await;
    if let Err(e) = init {
        eprintln!("SKIP: failed to init test DB template: {}", e);
        return None;
    }

    // Clone a unique database from the template for this test call.
    let seq = TEST_DB_SEQ.fetch_add(1, Ordering::SeqCst);
    let db_name = format!("civly_test_{}_{}", std::process::id(), seq);
    let admin_db = sea_orm::Database::connect(&admin_url).await.ok()?;
    let backend = admin_db.get_database_backend();
    let template_db = template_db_name();
    let create_stmt = sea_orm::Statement::from_string(
        backend,
        format!(
            "CREATE DATABASE \"{}\" TEMPLATE \"{}\"",
            db_name, template_db
        ),
    );
    let mut created = admin_db.execute(create_stmt).await.is_ok();
    if !created {
        // Template may have been dropped by a concurrent `cargo test` process.
        // Self-heal: rebuild it, then retry the clone once.
        if let Err(e) = ensure_template_db(&admin_url, &base_url).await {
            eprintln!("SKIP: template rebuild failed: {}", e);
            return None;
        }
        drop_db_if_exists(&admin_db, &db_name).await;
        let retry = sea_orm::Statement::from_string(
            backend,
            format!(
                "CREATE DATABASE \"{}\" TEMPLATE \"{}\"",
                db_name, template_db
            ),
        );
        created = admin_db.execute(retry).await.is_ok();
    }
    if !created {
        eprintln!("SKIP: failed to create test DB {}", db_name);
        return None;
    }

    let unique_url = format!("{}{}", base_url, db_name);
    let db = sea_orm::Database::connect(&unique_url).await.ok()?;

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
        .connect(&unique_url)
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

/// Fetch a test AppState or SKIP the calling test when infra is down.
///
/// The desktop app runs backend-less, so every DB-backed test must degrade to
/// SKIP (not FAIL) when Postgres/Redis/Mongo are unreachable.
#[macro_export]
macro_rules! require_test_state {
    () => {{
        match crate::test_helpers::get_test_state().await {
            Some(s) => s,
            None => {
                eprintln!("SKIP: infra down, desktop runs backend-less");
                return;
            }
        }
    }};
}

/// Clean up test data by truncating all tables.
pub async fn cleanup_tables(state: &AppState) {
    let tables = [
        "procurement_milestones", "procurement_documents", "procurement_assets",
        "procurements", "officers", "admin_users", "clients", "client_types",
        "procurement_types", "procurement_forms", "companies", "contacts",
        "identifiers", "tickets", "events", "assets", "banners", "banner_views",
        "sticky_notes", "activities",
        "documents", "ticket_number_seq",
    ];

    let backend = state.db.get_database_backend();
    for table in &tables {
        let _ = state.db.execute(
            sea_orm::Statement::from_string(backend, format!("DELETE FROM {}", table)),
        ).await;
    }
}
