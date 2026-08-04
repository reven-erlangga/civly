pub mod service;
pub mod types;

use crate::features::auth::TokenGuard;
use crate::idempotency::IdempotencyKey;
use crate::AppState;
use async_graphql::{Context, Object, Result as FieldResult};
pub use service::{EventService, Eventable};
pub use types::{CreateEventInput, Event, UpdateEventInput};

#[cfg(test)]
mod tests;

#[derive(Default)]
pub struct EventQuery;

#[Object(guard = "TokenGuard::new()")]
impl EventQuery {
    async fn events(
        &self,
        ctx: &Context<'_>,
        month: Option<i32>,
        year: Option<i32>,
    ) -> FieldResult<Vec<Event>> {
        let state = ctx.data::<AppState>()?;
        Ok(EventService::find_all(state, month, year).await?)
    }

    async fn events_by_ids(
        &self,
        ctx: &Context<'_>,
        ids: Vec<uuid::Uuid>,
    ) -> FieldResult<Vec<Event>> {
        let state = ctx.data::<AppState>()?;
        Ok(EventService::find_all_by_ids(state, &ids).await?)
    }
}

#[derive(Default)]
pub struct EventMutation;

#[Object(guard = "TokenGuard::new()")]
impl EventMutation {
    /// Create a new event.
    /// Supports idempotency via the `Idempotency-Key` header (Redis-backed).
    async fn create_event(&self, ctx: &Context<'_>, input: CreateEventInput) -> FieldResult<Event> {
        let state = ctx.data::<AppState>()?;
        let idempotency = ctx.data::<IdempotencyKey>()?;
        let result = EventService::create(state, idempotency.0.as_deref(), input).await
            .map_err(|e| async_graphql::Error::new(format!("Database error: {}", e)))?;
        Ok(result)
    }

    /// Update an existing event (partial update).
    async fn update_event(&self, ctx: &Context<'_>, id: uuid::Uuid, input: UpdateEventInput) -> FieldResult<Event> {
        let state = ctx.data::<AppState>()?;
        let result = EventService::update(state, id, input).await
            .map_err(|e| async_graphql::Error::new(format!("{}", e)))?;
        Ok(result)
    }

    /// Delete an event (hard delete).
    async fn delete_event(&self, ctx: &Context<'_>, id: uuid::Uuid) -> FieldResult<bool> {
        let state = ctx.data::<AppState>()?;
        EventService::delete(state, id).await
            .map_err(|e| async_graphql::Error::new(format!("{}", e)))
    }
}
