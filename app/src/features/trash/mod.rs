pub mod service;
pub mod types;

#[cfg(test)]
mod tests;

use crate::AppState;
use async_graphql::{Context, Object, Result as FieldResult};
pub use service::{TrashService};
pub use types::TrashItem;

#[derive(Default)]
pub struct TrashQuery;

#[Object]
impl TrashQuery {
    /// List all soft-deleted entities.
    async fn trash_items(&self, ctx: &Context<'_>) -> FieldResult<Vec<TrashItem>> {
        let state = ctx.data::<AppState>()?;
        TrashService::list(state).await
    }
}

#[derive(Default)]
pub struct TrashMutation;

#[Object]
impl TrashMutation {
    /// Restore a soft-deleted entity by compound id "{type}:{uuid}".
    async fn restore_from_trash(&self, ctx: &Context<'_>, id: String) -> FieldResult<TrashItem> {
        let state = ctx.data::<AppState>()?;
        TrashService::restore(state, &id).await
    }

    /// Permanently delete an entity by compound id "{type}:{uuid}".
    async fn permanently_delete(&self, ctx: &Context<'_>, id: String) -> FieldResult<bool> {
        let state = ctx.data::<AppState>()?;
        TrashService::permanent_delete(state, &id).await
    }
}
