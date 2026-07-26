pub mod service;
pub mod types;

use crate::AppState;
use async_graphql::{Context, Object, Result as FieldResult};
pub use service::{EventService, Eventable};
pub use types::{CreateEventInput, Event};

#[derive(Default)]
pub struct EventQuery;

#[Object]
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

#[Object]
impl EventMutation {
    async fn create_event(&self, ctx: &Context<'_>, input: CreateEventInput) -> FieldResult<Event> {
        let state = ctx.data::<AppState>()?;
        Ok(EventService::create(state, input).await?)
    }
}
