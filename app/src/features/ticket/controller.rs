use super::service::TicketService;
use super::types::*;
use crate::features::activation::PcFingerprint;
use crate::features::auth::TokenGuard;
use crate::services::repository::{FilterClause, FilterOp, PaginationParams};
use crate::AppState;
use async_graphql::{Context, Object, Result as FieldResult};

// ======================== QUERIES ========================

#[derive(Default)]
pub struct TicketQuery;

#[Object(guard = "TokenGuard::new()")]
impl TicketQuery {
    /// List tickets with pagination, filtering, and sorting.
    async fn list_tickets(
        &self,
        ctx: &Context<'_>,
        page: Option<i64>,
        limit: Option<i64>,
        sort: Option<String>,
        filter_status: Option<String>,
        filter_priority: Option<String>,
        filter_title_like: Option<String>,
        filter_created_by: Option<String>,
    ) -> FieldResult<PaginatedTickets> {
        let state = ctx.data::<AppState>()?;
        let p = PaginationParams {
            page: page.unwrap_or(1).max(1),
            limit: limit.unwrap_or(20).clamp(1, 100),
            sort_field: sort.as_deref().map(|s| {
                if s.starts_with('-') {
                    s[1..].to_string()
                } else {
                    s.to_string()
                }
            }),
            sort_desc: sort.as_deref().map(|s| s.starts_with('-')).unwrap_or(true),
            filters: {
                let mut f = Vec::new();
                if let Some(ref v) = filter_status {
                    f.push(FilterClause {
                        field: "status".into(),
                        op: FilterOp::Eq,
                        value: v.clone(),
                    });
                }
                if let Some(ref v) = filter_priority {
                    f.push(FilterClause {
                        field: "priority".into(),
                        op: FilterOp::Eq,
                        value: v.clone(),
                    });
                }
                if let Some(ref v) = filter_title_like {
                    f.push(FilterClause {
                        field: "title".into(),
                        op: FilterOp::Like,
                        value: v.clone(),
                    });
                }
                if let Some(ref v) = filter_created_by {
                    f.push(FilterClause {
                        field: "created_by".into(),
                        op: FilterOp::Eq,
                        value: v.clone(),
                    });
                }
                f
            },
        };

        TicketService::find_paginated(state, &p).await
    }

    /// Fetch a single ticket by its UUID.
    async fn ticket(&self, ctx: &Context<'_>, id: uuid::Uuid) -> FieldResult<Ticket> {
        let state = ctx.data::<AppState>()?;
        TicketService::find_by_id(state, id).await
    }
}

// ======================== MUTATIONS ========================

#[derive(Default)]
pub struct TicketMutation;

#[Object(guard = "TokenGuard::new()")]
impl TicketMutation {
    /// Create a new ticket. Requires active device fingerprint.
    async fn create_ticket(
        &self,
        ctx: &Context<'_>,
        ticket_data: CreateTicketInput,
    ) -> FieldResult<Ticket> {
        let state = ctx.data::<AppState>()?;
        let fp = ctx.data::<PcFingerprint>()?;
        TicketService::require_active_fingerprint(state, fp.0.as_deref()).await?;
        TicketService::create(state, ticket_data).await
    }

    async fn update_ticket(
        &self,
        ctx: &Context<'_>,
        id: uuid::Uuid,
        ticket_data: UpdateTicketInput,
    ) -> FieldResult<Ticket> {
        let state = ctx.data::<AppState>()?;
        let fp = ctx.data::<PcFingerprint>()?;
        TicketService::require_active_fingerprint(state, fp.0.as_deref()).await?;
        TicketService::update(state, id, ticket_data).await
    }

    async fn delete_ticket(&self, ctx: &Context<'_>, id: uuid::Uuid) -> FieldResult<bool> {
        let state = ctx.data::<AppState>()?;
        TicketService::delete(state, id).await
    }

    async fn sync_ticket_attachments(
        &self,
        ctx: &Context<'_>,
        ticket_id: uuid::Uuid,
        asset_ids: Vec<uuid::Uuid>,
    ) -> FieldResult<Ticket> {
        let state = ctx.data::<AppState>()?;
        TicketService::sync_attachments(state, ticket_id, asset_ids).await
    }
}
