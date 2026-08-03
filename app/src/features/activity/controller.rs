use crate::features::activity::service::ActivityService;
use crate::features::activity::types::{Activity, ActivityFilterInput};
use crate::features::auth::TokenGuard;
use crate::AppState;
use async_graphql::{Context, Object, Result as FieldResult};

#[derive(Default)]
pub struct ActivityQuery;

#[Object(guard = "TokenGuard::new()")]
impl ActivityQuery {
    /// Fetch all activities for a specific entity.
    async fn activities(
        &self,
        ctx: &Context<'_>,
        entity_id: uuid::Uuid,
        entity_type: String,
    ) -> FieldResult<Vec<Activity>> {
        let state = ctx.data::<AppState>()?;
        ActivityService::find_by_entity(state, entity_id, &entity_type)
            .await
            .map_err(|e| async_graphql::Error::new(format!("Database error: {}", e)))
    }

    /// Fetch all activities for a procurement and its sub-entities.
    async fn activities_by_procurement(
        &self,
        ctx: &Context<'_>,
        procurement_id: uuid::Uuid,
    ) -> FieldResult<Vec<Activity>> {
        let state = ctx.data::<AppState>()?;
        ActivityService::find_by_procurement(state, procurement_id)
            .await
            .map_err(|e| async_graphql::Error::new(format!("Database error: {}", e)))
    }

    /// Fetch all activities across all entities, ordered by newest first.
    async fn all_activities(
        &self,
        ctx: &Context<'_>,
        limit: Option<i32>,
        offset: Option<i32>,
    ) -> FieldResult<Vec<Activity>> {
        let state = ctx.data::<AppState>()?;
        ActivityService::find_all(state, limit.unwrap_or(50), offset.unwrap_or(0))
            .await
            .map_err(|e| async_graphql::Error::new(format!("Database error: {}", e)))
    }

    /// Fetch activities with optional server-side filters (audit log).
    async fn all_activities_filtered(
        &self,
        ctx: &Context<'_>,
        filter: ActivityFilterInput,
        limit: Option<i32>,
        offset: Option<i32>,
    ) -> FieldResult<Vec<Activity>> {
        let state = ctx.data::<AppState>()?;
        ActivityService::find_all_filtered(
            state,
            &filter,
            limit.unwrap_or(50),
            offset.unwrap_or(0),
        )
        .await
        .map_err(|e| async_graphql::Error::new(format!("Database error: {}", e)))
    }
}
