use super::service::UpdaterService;
use crate::AppState;
use rocket::http::Status;
use rocket::serde::json::Json;
use rocket::Route;

pub fn routes() -> Vec<Route> {
    routes![check_update]
}

/// GET /api/update/<target>/<current_version>
///
/// `target` is the Tauri updater target triple (e.g. `darwin-aarch64`,
/// `windows-x86_64`). Returns the updater JSON payload (200) when a newer
/// active release exists, or 204 No Content when the client is up to date.
///
/// Payload matches the `@tauri-apps/plugin-updater` static manifest schema.
#[get("/api/update/<target>/<current_version>")]
pub async fn check_update(
    target: String,
    current_version: String,
    state: &rocket::State<AppState>,
) -> Result<Json<serde_json::Value>, (Status, String)> {
    let release = UpdaterService::latest_for_platform(state, &target, &current_version)
        .await
        .map_err(|e| (Status::InternalServerError, format!("DB error: {}", e)))?;

    match release {
        Some(rel) => {
            let payload = UpdaterService::build_update_payload(&rel, &target);
            Ok(Json(serde_json::to_value(&payload).unwrap_or_default()))
        }
        None => Err((Status::NoContent, String::new())),
    }
}
