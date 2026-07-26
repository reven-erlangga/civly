#[macro_use]
extern crate rocket;

pub mod cors;
pub mod entity;
pub mod features;
pub mod graphql;
pub mod idempotency;
pub mod pagination;
pub mod repository;
pub mod services;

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

// Rocket entrypoint/launch handler
#[launch]
async fn rocket() -> _ {
    // Ambil URL Redis & Database dari env
    let redis_url =
        std::env::var("REDIS_URL").unwrap_or_else(|_| "redis://127.0.0.1:6379".to_string());
    let db_url = std::env::var("DATABASE_URL")
        .unwrap_or_else(|_| "postgres://postgres:postgres@127.0.0.1:5432/civly_db".to_string());
    let mongo_url =
        std::env::var("MONGO_URL").unwrap_or_else(|_| "mongodb://127.0.0.1:27017".to_string());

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

    // Seed initial AI document
    if let Err(e) =
        features::chatbot::service::ChatbotService::seed_initial_ai_document(&mongo_client).await
    {
        rocket::error!("Failed to seed initial-ai.md document: {:?}", e);
    }

    // Jalankan migrasi database
    run_migrations(&db_pool).await;

    let app_state = AppState {
        redis_client,
        cache,
        db,
        db_pool,
        mongo_client,
    };

    let schema = async_graphql::Schema::build(
        graphql::QueryRoot::default(),
        graphql::MutationRoot::default(),
        graphql::SubscriptionRoot::default(),
    )
    .data(app_state.clone())
    .finish();

    // Start background auto backup worker
    features::backup::BackupService::start_background_worker(app_state.clone());

    rocket::build()
        .attach(cors::CORS)
        .manage(app_state)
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
        .mount("/", features::ticket::rest::routes())
        .mount("/", features::activation::rest::routes())
        .mount("/", features::chatbot::rest::routes())
        .mount("/", features::upload::rest::routes())
}

/// Run database migrations using sqlx's built-in migration runner.
pub async fn run_migrations(pool: &sqlx::PgPool) {
    match sqlx::migrate!("./migrations").run(pool).await {
        Ok(_) => rocket::info!("Database migrations applied successfully"),
        Err(e) => rocket::error!("Migration error: {:?}", e),
    }
}
