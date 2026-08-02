use crate::features::auth::TokenGuard;
use crate::features::search::service::SearchService;
use crate::features::search::types::{SearchResult, SmartSearchInput};
use crate::AppState;
use async_graphql::{Context, Object, Result as FieldResult};

#[derive(Default)]
pub struct SearchQuery;

#[Object(guard = "TokenGuard::new()")]
impl SearchQuery {
    /// Global smart search across companies, tickets, and events.
    /// Min query length: 2 characters.
    async fn smart_search(
        &self,
        ctx: &Context<'_>,
        input: SmartSearchInput,
    ) -> FieldResult<Vec<SearchResult>> {
        let state = ctx.data::<AppState>()?;
        let limit = input.limit_per_category.unwrap_or(5);
        SearchService::smart_search(state, &input.query, limit).await
    }
}
