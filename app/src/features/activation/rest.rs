use super::{ActivationService, CreateLicenseKeyInput, LicenseKey};
use crate::features::ticket::rest::ApiResponse;
use crate::AppState;
use rocket::http::Status;
use rocket::request::{FromRequest, Outcome, Request};
use rocket::serde::json::Json;
use rocket::State;

pub struct ClientManagementAuth;

#[rocket::async_trait]
impl<'r> FromRequest<'r> for ClientManagementAuth {
    type Error = &'static str;

    async fn from_request(req: &'r Request<'_>) -> Outcome<Self, Self::Error> {
        let expected_key = std::env::var("CLIENT_MANAGEMENT_API_KEY")
            .unwrap_or_else(|_| "secret_client_key".to_string());

        let client_key = req.headers().get_one("X-Api-Key");

        match client_key {
            Some(key) if key == expected_key => Outcome::Success(ClientManagementAuth),
            _ => Outcome::Error((
                Status::Unauthorized,
                "Unauthorized: Invalid or missing API key",
            )),
        }
    }
}

// Helpers
fn ok<T: serde::Serialize>(data: T) -> Json<ApiResponse<T>> {
    Json(ApiResponse {
        success: true,
        data: Some(data),
        error: None,
    })
}

fn err<T: serde::Serialize>(msg: &str) -> Json<ApiResponse<T>> {
    Json(ApiResponse {
        success: false,
        data: None,
        error: Some(msg.to_string()),
    })
}

/// `POST /api/activation/license`
#[post("/api/activation/license", data = "<body>")]
pub async fn rest_create_license(
    state: &State<AppState>,
    _auth: ClientManagementAuth,
    body: Json<CreateLicenseKeyInput>,
) -> Json<ApiResponse<LicenseKey>> {
    match ActivationService::create_license_key(state.inner(), body.into_inner()).await {
        Ok(lk) => ok(lk),
        Err(e) => err(&e.message),
    }
}

/// `POST /api/activation/license/<id>/revoke`
#[post("/api/activation/license/<id>/revoke")]
pub async fn rest_revoke_license(
    state: &State<AppState>,
    _auth: ClientManagementAuth,
    id: &str,
) -> Json<ApiResponse<LicenseKey>> {
    let uuid = match uuid::Uuid::parse_str(id) {
        Ok(u) => u,
        Err(_) => return err("Invalid UUID format"),
    };

    match ActivationService::revoke_license_key(state.inner(), uuid).await {
        Ok(lk) => ok(lk),
        Err(e) => err(&e.message),
    }
}

/// `POST /api/activation/license/<id>/unbind`
#[post("/api/activation/license/<id>/unbind")]
pub async fn rest_unbind_license(
    state: &State<AppState>,
    _auth: ClientManagementAuth,
    id: &str,
) -> Json<ApiResponse<LicenseKey>> {
    let uuid = match uuid::Uuid::parse_str(id) {
        Ok(u) => u,
        Err(_) => return err("Invalid UUID format"),
    };

    match ActivationService::unbind_license_key(state.inner(), uuid).await {
        Ok(lk) => ok(lk),
        Err(e) => err(&e.message),
    }
}

pub fn routes() -> Vec<rocket::Route> {
    routes![
        rest_create_license,
        rest_revoke_license,
        rest_unbind_license,
    ]
}
