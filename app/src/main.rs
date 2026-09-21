#[macro_use]
extern crate rocket;

pub mod cors;
pub mod entity;
pub mod features;
pub mod graphql;
pub mod idempotency;
pub mod middleware;
pub mod pagination;
pub mod repository;
pub mod services;

#[cfg(test)]
pub mod test_helpers;

#[cfg(test)]
pub mod graphql_integration_tests;

#[cfg(test)]
pub mod rest_integration_tests;

use rocket::serde::json::Json;

// Shared AppState untuk seluruh endpoint
#[derive(Clone)]
pub struct AppState {
    pub redis_client: redis::Client,
    pub cache: services::redis::CacheClient,
    pub db: sea_orm::DatabaseConnection,
    pub db_pool: sqlx::PgPool,
    pub mongo_client: mongodb::Client,
}

use rocket::response::Redirect;

// Rute utama: redirect ke GraphQL Playground
#[get("/")]
fn index() -> Redirect {
    Redirect::to(uri!(crate::graphql::graphql_playground))
}

// Endpoint health check
#[get("/api/health")]
fn health() -> Json<serde_json::Value> {
    Json(serde_json::json!({
        "status": "healthy",
        "timestamp": chrono::Utc::now().to_rfc3339()
    }))
}

/// Build a Rocket instance from an AppState.
pub fn build_rocket(state: AppState) -> rocket::Rocket<rocket::Build> {
    let schema = async_graphql::Schema::build(
        graphql::QueryRoot::default(),
        graphql::MutationRoot::default(),
        graphql::SubscriptionRoot::default(),
    )
    .data(state.clone())
    .finish();

    // Start background auto backup worker
    features::backup::BackupService::start_background_worker(state.clone());

    rocket::build()
        .attach(cors::CORS)
        .manage(state)
        .manage(schema)
        .mount(
            "/",
            routes![
                index,
                health,
                cors::cors_preflight,
                cors::cors_preflight_graphql,
                graphql::graphql_handler,
                graphql::graphql_playground,
                graphql::graphql_ws,
            ],
        )
        .mount("/", features::upload::rest::routes())
        .mount("/", features::updater::rest::routes())
        .mount("/", features::banner::rest::routes())
}

/// Create AppState by connecting to all services.
pub async fn create_app_state() -> AppState {
    let redis_url =
        std::env::var("REDIS_URL").unwrap_or_else(|_| "redis://127.0.0.1:6379".to_string());
    let db_url = std::env::var("DATABASE_URL")
        .unwrap_or_else(|_| "postgres://admin:admin@127.0.0.1:5432/civly".to_string());
    let mongo_url = std::env::var("MONGO_URL")
        .unwrap_or_else(|_| "mongodb://admin:admin@127.0.0.1:27017".to_string());

    let redis_client = redis::Client::open(redis_url).expect("Invalid Redis URL");
    let cache = services::redis::CacheClient::from_env();

    // Inisialisasi SeaORM database connection
    let db = sea_orm::Database::connect(&db_url)
        .await
        .expect("Failed to connect SeaORM database");

    // Inisialisasi PgPool (masih dipakai oleh beberapa service + migrations)
    let db_pool = sqlx::postgres::PgPoolOptions::new()
        .max_connections(2)
        .connect(&db_url)
        .await
        .expect("Failed to connect to PostgreSQL");

    // Inisialisasi MongoDB Client secara asinkron
    let mongo_client = mongodb::Client::with_uri_str(&mongo_url)
        .await
        .expect("Failed to connect to MongoDB");

    AppState {
        redis_client,
        cache,
        db,
        db_pool,
        mongo_client,
    }
}

// Rocket entrypoint/launch handler
#[launch]
async fn rocket() -> _ {
    let app_state = create_app_state().await;

    // Jalankan migrasi database
    run_migrations(&app_state.db_pool).await;

    build_rocket(app_state)
}

/// Run database migrations using sqlx's built-in migration runner.
pub async fn run_migrations(pool: &sqlx::PgPool) {
    match sqlx::migrate!("./migrations").run(pool).await {
        Ok(_) => rocket::info!("Database migrations applied successfully"),
        Err(e) => rocket::error!("Migration error: {:?}", e),
    }
}

#[cfg(test)]
mod tests {
    use crate::test_helpers::*;

    #[tokio::test]
    async fn test_run_migrations() {
        let Some(state) = get_test_state().await else { eprintln!("SKIP"); return };
        // run_migrations should succeed (idempotent).
        crate::run_migrations(&state.db_pool).await;
        // Verify a table exists (e.g. companies).
        let row = sqlx::query_scalar::<_, i64>("SELECT count(*) FROM companies")
            .fetch_one(&state.db_pool).await;
        assert!(row.is_ok());
        eprintln!("PASS: test_run_migrations");
    }

    #[tokio::test]
    async fn test_create_app_state() {
        // create_app_state connects to real services and panics when they are
        // down; run it isolated so we SKIP instead (desktop runs backend-less).
        let res = tokio::spawn(async { crate::create_app_state().await }).await;
        if res.is_err() {
            eprintln!("SKIP: infra down, desktop runs backend-less");
            return;
        }
        eprintln!("PASS: test_create_app_state");
    }
}
