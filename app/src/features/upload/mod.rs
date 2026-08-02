pub mod rest;
pub mod service;
pub mod types;

use crate::features::auth::TokenGuard;
use crate::AppState;
use async_graphql::{Context, Object, Result as FieldResult};
use service::UploadService;
use types::{Asset, ImageKitAuth, UploadFileInput};

#[derive(Default)]
pub struct UploadQuery;

#[Object]
impl UploadQuery {
    async fn upload_auth(&self, _ctx: &Context<'_>) -> FieldResult<ImageKitAuth> {
        UploadService::generate_auth()
    }
}

#[derive(Default)]
pub struct UploadMutation;

#[Object]
impl UploadMutation {
    async fn compress_pdf(&self, _ctx: &Context<'_>, pdf_base64: String) -> FieldResult<String> {
        UploadService::compress_pdf(&pdf_base64)
    }

    /// Upload a file via GraphQL (base64 encoded). Server uploads to ImageKit and creates an asset record.
    /// Returns the created Asset with UUID for use with syncTicketAttachments.
    #[graphql(guard = "TokenGuard::new()")]
    async fn upload_file(&self, ctx: &Context<'_>, input: UploadFileInput) -> FieldResult<Asset> {
        let state = ctx.data::<AppState>()?;
        let tier = crate::features::activation::ActivationService::get_tier(state, None).await;
        if tier != crate::features::activation::Tier::Subscription {
            return Err(async_graphql::Error::new("Uploading data to database/cloud is not available in Basic Tier. Please activate subscription."));
        }
        UploadService::upload_file(state, input).await
    }
}

#[cfg(test)]
mod tests;
