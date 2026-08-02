pub mod rest;
pub mod service;
pub mod types;

#[cfg(test)]
mod tests;

use crate::features::auth::TokenGuard;
use crate::AppState;
use async_graphql::{Context, Object, Result as FieldResult};
pub use service::UpdaterService;
pub use types::{CreateReleaseInput, Release};

#[derive(Default)]
pub struct UpdaterQuery;

#[async_graphql::Object]
impl UpdaterQuery {
    /// List all releases (management).
    async fn releases(&self, ctx: &Context<'_>) -> FieldResult<Vec<Release>> {
        let state = ctx.data::<AppState>()?;
        UpdaterService::find_all(state).await
    }
}

#[derive(Default)]
pub struct UpdaterMutation;

#[async_graphql::Object(guard = "TokenGuard::new()")]
impl UpdaterMutation {
    async fn create_release(
        &self,
        ctx: &Context<'_>,
        input: CreateReleaseInput,
    ) -> FieldResult<Release> {
        let state = ctx.data::<AppState>()?;
        UpdaterService::create_release(state, input).await
    }

    async fn delete_release(&self, ctx: &Context<'_>, id: uuid::Uuid) -> FieldResult<bool> {
        let state = ctx.data::<AppState>()?;
        UpdaterService::delete_release(state, id).await
    }
}
