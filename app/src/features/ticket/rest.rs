use super::service::TicketService;
use super::types::{CreateTicketInput, Ticket, TicketPriority, TicketStatus, UpdateTicketInput};
use crate::features::activation::ActivationService;
use crate::features::activation::PcFingerprint;
use crate::features::activation::Tier;
use crate::services::repository::{FilterClause, FilterOp, PaginationParams};
use crate::AppState;
use rocket::serde::json::Json;
use rocket::serde::{Deserialize, Serialize};
use rocket::State;

// ======================== RESPONSE WRAPPERS ========================

#[derive(Serialize, Deserialize)]
#[serde(crate = "rocket::serde")]
pub struct ApiResponse<T> {
    pub success: bool,
    pub data: Option<T>,
    pub error: Option<String>,
}

#[derive(Serialize)]
#[serde(crate = "rocket::serde")]
pub struct PaginatedResponse {
    pub success: bool,
    pub data: Vec<Ticket>,
    pub page: i64,
    pub limit: i64,
    pub total: i64,
    pub total_pages: i64,
}

// ======================== REQUEST BODY ========================

#[derive(Deserialize, Clone)]
#[serde(crate = "rocket::serde")]
pub struct CreateTicketJson {
    pub title: String,
    pub description: Option<String>,
    pub status: Option<TicketStatus>,
    pub priority: Option<TicketPriority>,
    pub company_id: Option<uuid::Uuid>,
    pub attachment_asset_ids: Option<Vec<uuid::Uuid>>,
    pub created_by: Option<String>,
}

#[derive(Deserialize, Clone)]
#[serde(crate = "rocket::serde")]
pub struct UpdateTicketJson {
    pub title: Option<String>,
    pub description: Option<String>,
    pub status: Option<TicketStatus>,
    pub priority: Option<TicketPriority>,
    pub attachment_asset_ids: Option<Vec<uuid::Uuid>>,
}

// ======================== QUERY PARAMS ========================

#[derive(FromForm)]
pub struct TicketListParams {
    pub page: Option<i64>,
    pub limit: Option<i64>,
    pub sort: Option<String>,
    pub filter_status: Option<String>,
    pub filter_priority: Option<String>,
    pub filter_title_like: Option<String>,
    pub filter_created_by: Option<String>,
}

// ======================== HELPERS ========================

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

async fn require_active(state: &AppState, fp: &PcFingerprint) -> Result<(), String> {
    let tier = ActivationService::get_tier(state, fp.0.as_deref()).await;
    if tier != Tier::Subscription {
        return Err(
            "Activation Required: only activated devices can perform this action".to_string(),
        );
    }
    Ok(())
}

fn build_pagination(params: &TicketListParams) -> PaginationParams {
    PaginationParams {
        page: params.page.unwrap_or(1).max(1),
        limit: params.limit.unwrap_or(20).clamp(1, 100),
        sort_field: params.sort.as_deref().map(|s| {
            if s.starts_with('-') {
                s[1..].to_string()
            } else {
                s.to_string()
            }
        }),
        sort_desc: params
            .sort
            .as_deref()
            .map(|s| s.starts_with('-'))
            .unwrap_or(true),
        filters: {
            let mut f = Vec::new();
            if let Some(ref v) = params.filter_status {
                f.push(FilterClause {
                    field: "status".into(),
                    op: FilterOp::Eq,
                    value: v.clone(),
                });
            }
            if let Some(ref v) = params.filter_priority {
                f.push(FilterClause {
                    field: "priority".into(),
                    op: FilterOp::Eq,
                    value: v.clone(),
                });
            }
            if let Some(ref v) = params.filter_title_like {
                f.push(FilterClause {
                    field: "title".into(),
                    op: FilterOp::Like,
                    value: v.clone(),
                });
            }
            if let Some(ref v) = params.filter_created_by {
                f.push(FilterClause {
                    field: "created_by".into(),
                    op: FilterOp::Eq,
                    value: v.clone(),
                });
            }
            f
        },
    }
}

// ======================== ROUTES ========================

/// `GET /api/tickets?page=1&limit=20&sort=-created_at&filter_status=open`
#[get("/api/tickets?<params..>")]
pub async fn rest_list_tickets(
    state: &State<AppState>,
    params: TicketListParams,
) -> Json<PaginatedResponse> {
    let p = build_pagination(&params);
    match TicketService::find_paginated(state.inner(), &p).await {
        Ok(result) => Json(PaginatedResponse {
            success: true,
            data: result.data,
            page: result.page,
            limit: result.limit,
            total: result.total,
            total_pages: result.total_pages,
        }),
        Err(_) => Json(PaginatedResponse {
            success: false,
            data: vec![],
            page: 1,
            limit: 20,
            total: 0,
            total_pages: 0,
        }),
    }
}

/// `GET /api/tickets/<id>`
#[get("/api/tickets/<id>")]
pub async fn rest_get_ticket(state: &State<AppState>, id: &str) -> Json<ApiResponse<Ticket>> {
    let uuid = match uuid::Uuid::parse_str(id) {
        Ok(u) => u,
        Err(_) => return err("Invalid UUID format"),
    };

    match TicketService::find_by_id(state.inner(), uuid).await {
        Ok(t) => ok(t),
        Err(_) => err("Ticket not found"),
    }
}

/// `GET /api/tickets/number/<number>` — fetch by ticket number (e.g. TKT-20260620-0001)
#[get("/api/tickets/number/<number>")]
pub async fn rest_get_ticket_by_number(
    state: &State<AppState>,
    number: &str,
) -> Json<ApiResponse<Ticket>> {
    match TicketService::find_by_ticket_number(state.inner(), number).await {
        Ok(t) => ok(t),
        Err(_) => err("Ticket not found"),
    }
}

/// `POST /api/tickets` — create ticket (requires active fingerprint)
#[post("/api/tickets", data = "<body>")]
pub async fn rest_create_ticket(
    state: &State<AppState>,
    fp: PcFingerprint,
    body: Json<CreateTicketJson>,
) -> Json<ApiResponse<Ticket>> {
    if let Err(msg) = require_active(state.inner(), &fp).await {
        return err::<Ticket>(&msg);
    }

    let input = CreateTicketInput {
        title: body.title.clone(),
        description: body.description.clone(),
        status: body.status,
        priority: body.priority,
        company_id: body.company_id,
        attachment_asset_ids: body.attachment_asset_ids.clone(),
        created_by: body.created_by.clone(),
    };

    match TicketService::create(state.inner(), input).await {
        Ok(t) => ok(t),
        Err(e) => err(&e.message),
    }
}

/// `PUT /api/tickets/<id>` — update ticket (requires active fingerprint)
#[put("/api/tickets/<id>", data = "<body>")]
pub async fn rest_update_ticket(
    state: &State<AppState>,
    fp: PcFingerprint,
    id: &str,
    body: Json<UpdateTicketJson>,
) -> Json<ApiResponse<Ticket>> {
    if let Err(msg) = require_active(state.inner(), &fp).await {
        return err::<Ticket>(&msg);
    }

    let uuid = match uuid::Uuid::parse_str(id) {
        Ok(u) => u,
        Err(_) => return err("Invalid UUID format"),
    };

    let input = UpdateTicketInput {
        title: body.title.clone(),
        description: body.description.clone(),
        status: body.status,
        priority: body.priority,
        attachment_asset_ids: body.attachment_asset_ids.clone(),
    };

    match TicketService::update(state.inner(), uuid, input).await {
        Ok(t) => ok(t),
        Err(e) => err(&e.message),
    }
}

/// `DELETE /api/tickets/<id>` — delete ticket
#[delete("/api/tickets/<id>")]
pub async fn rest_delete_ticket(state: &State<AppState>, id: &str) -> Json<ApiResponse<bool>> {
    let uuid = match uuid::Uuid::parse_str(id) {
        Ok(u) => u,
        Err(_) => return err("Invalid UUID format"),
    };

    match TicketService::delete(state.inner(), uuid).await {
        Ok(_) => ok(true),
        Err(e) => err(&e.message),
    }
}

/// Collect all REST routes for mounting.
pub fn routes() -> Vec<rocket::Route> {
    routes![
        rest_list_tickets,
        rest_get_ticket,
        rest_get_ticket_by_number,
        rest_create_ticket,
        rest_update_ticket,
        rest_delete_ticket,
    ]
}
