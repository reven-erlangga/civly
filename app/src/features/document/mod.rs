pub mod service;
pub mod types;

#[cfg(test)]
mod tests;

use crate::features::auth::TokenGuard;
use crate::AppState;
use async_graphql::{Context, Object, Result as FieldResult};
pub use service::{DocumentService, Documentable};
pub use types::{CreateDocumentInput, Document};

#[derive(Default)]
pub struct DocumentQuery;

#[Object(guard = "TokenGuard::new()")]
impl DocumentQuery {
    async fn documents_by_ids(
        &self,
        ctx: &Context<'_>,
        ids: Vec<uuid::Uuid>,
    ) -> FieldResult<Vec<Document>> {
        let state = ctx.data::<AppState>()?;
        Ok(DocumentService::find_all_by_ids(state, &ids).await?)
    }
}

#[derive(Default)]
pub struct DocumentMutation;

#[Object(guard = "TokenGuard::new()")]
impl DocumentMutation {
    async fn create_document(
        &self,
        ctx: &Context<'_>,
        input: CreateDocumentInput,
    ) -> FieldResult<Document> {
        let state = ctx.data::<AppState>()?;
        Ok(DocumentService::create(state, &state.mongo_client, input).await?)
    }
}
