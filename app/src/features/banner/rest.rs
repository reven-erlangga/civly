use super::service::BannerService;
use super::Banner;
use crate::features::procurement::auth::AdminUser;
use crate::AppState;
use rocket::serde::json::Json;
use rocket::serde::{Deserialize, Serialize};
use rocket::Route;
use rocket::State;

#[derive(Serialize)]
pub struct ApiResponse<T: Serialize> {
    pub success: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub data: Option<T>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub error: Option<String>,
}

fn ok<T: Serialize>(data: T) -> Json<ApiResponse<T>> {
    Json(ApiResponse {
        success: true,
        data: Some(data),
        error: None,
    })
}

fn err<T: Serialize>(msg: &str) -> Json<ApiResponse<T>> {
    Json(ApiResponse {
        success: false,
        data: None,
        error: Some(msg.to_string()),
    })
}

/// Collect all REST routes for mounting.
pub fn routes() -> Vec<Route> {
    routes![
        rest_list_banners,
        rest_get_banner,
        rest_create_banner,
        rest_update_banner,
        rest_delete_banner,
        rest_toggle_banner
    ]
}

#[derive(Deserialize, Clone)]
#[serde(crate = "rocket::serde")]
pub struct CreateBannerJson {
    pub title: String,
    pub content: String,
    #[serde(default)]
    pub is_active: Option<bool>,
    #[serde(default)]
    pub meta: Option<serde_json::Value>,
    #[serde(default)]
    pub start_at: Option<chrono::DateTime<chrono::Utc>>,
    #[serde(default)]
    pub end_at: Option<chrono::DateTime<chrono::Utc>>,
}

#[derive(Deserialize, Clone)]
#[serde(crate = "rocket::serde")]
pub struct UpdateBannerJson {
    #[serde(default)]
    pub title: Option<String>,
    #[serde(default)]
    pub content: Option<String>,
    #[serde(default)]
    pub is_active: Option<bool>,
    #[serde(default)]
    pub meta: Option<serde_json::Value>,
    #[serde(default)]
    pub start_at: Option<chrono::DateTime<chrono::Utc>>,
    #[serde(default)]
    pub end_at: Option<chrono::DateTime<chrono::Utc>>,
}

/// `GET /api/banners` — list all banners (optionally filter by is_active)
#[get("/api/banners?<is_active>")]
pub async fn rest_list_banners(
    state: &State<AppState>,
    _auth: AdminUser,
    is_active: Option<bool>,
) -> Json<ApiResponse<Vec<Banner>>> {
    match BannerService::find_all(state.inner(), is_active, None).await {
        Ok(banners) => ok(banners),
        Err(e) => err(&e.message),
    }
}

/// `GET /api/banners/<id>` — get single banner
#[get("/api/banners/<id>")]
pub async fn rest_get_banner(
    state: &State<AppState>,
    _auth: AdminUser,
    id: uuid::Uuid,
) -> Json<ApiResponse<Banner>> {
    match BannerService::find_by_id(state.inner(), id).await {
        Ok(banner) => ok(banner),
        Err(e) => err(&e.message),
    }
}

/// `POST /api/banners` — create banner
#[post("/api/banners", data = "<body>")]
pub async fn rest_create_banner(
    state: &State<AppState>,
    _auth: AdminUser,
    body: Json<CreateBannerJson>,
) -> Json<ApiResponse<Banner>> {
    let b = body.into_inner();
    match BannerService::create(
        state.inner(),
        b.title,
        b.content,
        b.is_active,
        b.meta,
        b.start_at,
        b.end_at,
    )
    .await
    {
        Ok(banner) => {
            state.cache.invalidate("banner").await;
            ok(banner)
        }
        Err(e) => err(&e.message),
    }
}

/// `PUT /api/banners/<id>` — update banner
#[put("/api/banners/<id>", data = "<body>")]
pub async fn rest_update_banner(
    state: &State<AppState>,
    _auth: AdminUser,
    id: uuid::Uuid,
    body: Json<UpdateBannerJson>,
) -> Json<ApiResponse<Banner>> {
    let b = body.into_inner();
    match BannerService::update(
        state.inner(),
        id,
        b.title,
        b.content,
        b.is_active,
        b.meta,
        b.start_at.map(Some),
        b.end_at.map(Some),
    )
    .await
    {
        Ok(banner) => {
            state.cache.invalidate("banner").await;
            ok(banner)
        }
        Err(e) => err(&e.message),
    }
}

/// `DELETE /api/banners/<id>` — soft delete banner
#[delete("/api/banners/<id>")]
pub async fn rest_delete_banner(
    state: &State<AppState>,
    _auth: AdminUser,
    id: uuid::Uuid,
) -> Json<ApiResponse<bool>> {
    match BannerService::delete(state.inner(), id).await {
        Ok(deleted) => {
            state.cache.invalidate("banner").await;
            ok(deleted)
        }
        Err(e) => err(&e.message),
    }
}

/// `PATCH /api/banners/<id>/toggle?is_active=<bool>` — toggle active
#[patch("/api/banners/<id>/toggle", data = "<body>")]
pub async fn rest_toggle_banner(
    state: &State<AppState>,
    _auth: AdminUser,
    id: uuid::Uuid,
    body: Json<UpdateBannerJson>,
) -> Json<ApiResponse<Banner>> {
    let is_active = body.into_inner().is_active.unwrap_or(true);
    match BannerService::toggle_active(state.inner(), id, is_active).await {
        Ok(banner) => {
            state.cache.invalidate("banner").await;
            ok(banner)
        }
        Err(e) => err(&e.message),
    }
}
