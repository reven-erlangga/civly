use crate::features::activation::{ActivationService, PcFingerprint, Tier};
use crate::features::auth::TokenGuard;
use crate::features::chatbot::service::ChatbotService;
use crate::features::chatbot::types::{ChatMessage, UploadedDocument, UploadedDocumentInput};
use crate::AppState;
use async_graphql::{Context, Object, Result as FieldResult};

#[derive(Default)]
pub struct ChatbotQuery;

#[Object(guard = "TokenGuard::new()")]
impl ChatbotQuery {
    async fn chat_history(&self, ctx: &Context<'_>) -> FieldResult<Vec<ChatMessage>> {
        let state = ctx.data::<AppState>()?;
        let fingerprint_opt = ctx
            .data::<PcFingerprint>()
            .ok()
            .and_then(|f| f.0.as_deref());
        let fingerprint = match fingerprint_opt {
            Some(fp) => fp,
            None => {
                return Err(async_graphql::Error::new(
                    "Missing PC fingerprint. Please send X-PC-Fingerprint header.",
                ))
            }
        };
        let tier = ActivationService::get_tier(state, Some(fingerprint)).await;
        if tier != Tier::Subscription {
            return Err(async_graphql::Error::new(
                "AI Assistant is not available in Basic Tier. Please activate subscription.",
            ));
        }
        ChatbotService::get_chat_history(&state.mongo_client).await
    }

    async fn documents(&self, ctx: &Context<'_>) -> FieldResult<Vec<UploadedDocument>> {
        let state = ctx.data::<AppState>()?;
        let fingerprint_opt = ctx
            .data::<PcFingerprint>()
            .ok()
            .and_then(|f| f.0.as_deref());
        let fingerprint = match fingerprint_opt {
            Some(fp) => fp,
            None => {
                return Err(async_graphql::Error::new(
                    "Missing PC fingerprint. Please send X-PC-Fingerprint header.",
                ))
            }
        };
        let tier = ActivationService::get_tier(state, Some(fingerprint)).await;
        if tier != Tier::Subscription {
            return Err(async_graphql::Error::new(
                "AI Assistant is not available in Basic Tier. Please activate subscription.",
            ));
        }
        ChatbotService::get_documents(&state.mongo_client).await
    }
}

#[derive(Default)]
pub struct ChatbotMutation;

#[Object(guard = "TokenGuard::new()")]
impl ChatbotMutation {
    async fn save_document(
        &self,
        ctx: &Context<'_>,
        doc_data: UploadedDocumentInput,
    ) -> FieldResult<bool> {
        let state = ctx.data::<AppState>()?;
        let fingerprint_opt = ctx
            .data::<PcFingerprint>()
            .ok()
            .and_then(|f| f.0.as_deref());
        let fingerprint = match fingerprint_opt {
            Some(fp) => fp,
            None => {
                return Err(async_graphql::Error::new(
                    "Missing PC fingerprint. Please send X-PC-Fingerprint header.",
                ))
            }
        };
        let tier = ActivationService::get_tier(state, Some(fingerprint)).await;
        if tier != Tier::Subscription {
            return Err(async_graphql::Error::new(
                "AI Assistant is not available in Basic Tier. Please activate subscription.",
            ));
        }
        ChatbotService::save_document(&state.mongo_client, doc_data).await
    }

    async fn chat(&self, ctx: &Context<'_>, message: String) -> FieldResult<String> {
        let state = ctx.data::<AppState>()?;
        let fingerprint_opt = ctx
            .data::<PcFingerprint>()
            .ok()
            .and_then(|f| f.0.as_deref());
        let fingerprint = match fingerprint_opt {
            Some(fp) => fp,
            None => {
                return Err(async_graphql::Error::new(
                    "Missing PC fingerprint. Please send X-PC-Fingerprint header.",
                ))
            }
        };
        let tier = ActivationService::get_tier(state, Some(fingerprint)).await;
        if tier != Tier::Subscription {
            return Err(async_graphql::Error::new(
                "AI Assistant is not available in Basic Tier. Please activate subscription.",
            ));
        }
        ChatbotService::chat(state, &state.mongo_client, message).await
    }
}
