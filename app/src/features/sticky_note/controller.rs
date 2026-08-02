use crate::features::activation::middleware::PcFingerprint;
use crate::features::auth::TokenGuard;
use crate::features::sticky_note::service::StickyNoteService;
use crate::features::sticky_note::types::{CreateStickyNoteInput, StickyNote, UpdateStickyNoteInput};
use crate::idempotency::IdempotencyKey;
use crate::AppState;
use async_graphql::{Context, Object, Result as FieldResult};

// ======================== QUERIES (GraphQL Resolvers) ========================

#[derive(Default)]
pub struct StickyNoteQuery;

#[Object]
impl StickyNoteQuery {
    /// Fetch all sticky notes for this PC, newest first.
    async fn list_all_sticky_notes(&self, ctx: &Context<'_>) -> FieldResult<Vec<StickyNote>> {
        let state = ctx.data::<AppState>()?;
        let fingerprint = ctx.data::<PcFingerprint>()?
            .0
            .as_deref()
            .ok_or_else(|| async_graphql::Error::new("PC fingerprint not provided"))?;

        StickyNoteService::list_all(state, fingerprint).await
    }

    /// Fetch sticky notes with a limit for this PC, newest first.
    async fn list_sticky_notes(
        &self,
        ctx: &Context<'_>,
        limit: i64,
    ) -> FieldResult<Vec<StickyNote>> {
        let state = ctx.data::<AppState>()?;
        let fingerprint = ctx.data::<PcFingerprint>()?
            .0
            .as_deref()
            .ok_or_else(|| async_graphql::Error::new("PC fingerprint not provided"))?;

        StickyNoteService::list(state, fingerprint, limit).await
    }
}

// ======================== MUTATIONS (GraphQL Resolvers) ========================

#[derive(Default)]
pub struct StickyNoteMutation;

#[Object]
impl StickyNoteMutation {
    /// Create a sticky note tied to this PC.
    /// Supports idempotency via the `Idempotency-Key` header (Redis-backed)
    /// and optional client-provided `id` field.
    #[graphql(guard = "TokenGuard::new()")]
    async fn create_sticky_note(
        &self,
        ctx: &Context<'_>,
        input: CreateStickyNoteInput,
    ) -> FieldResult<StickyNote> {
        let state = ctx.data::<AppState>()?;
        let fingerprint = ctx.data::<PcFingerprint>()?
            .0
            .as_deref()
            .ok_or_else(|| async_graphql::Error::new("PC fingerprint not provided"))?;
        let idempotency = ctx.data::<IdempotencyKey>()?;

        StickyNoteService::create(state, fingerprint, idempotency.0.as_deref(), input).await
    }

    /// Update a sticky note. Only allowed if owned by this PC.
    #[graphql(guard = "TokenGuard::new()")]
    async fn update_sticky_note(
        &self,
        ctx: &Context<'_>,
        input: UpdateStickyNoteInput,
    ) -> FieldResult<StickyNote> {
        let state = ctx.data::<AppState>()?;
        let fingerprint = ctx.data::<PcFingerprint>()?
            .0
            .as_deref()
            .ok_or_else(|| async_graphql::Error::new("PC fingerprint not provided"))?;

        StickyNoteService::update(state, fingerprint, input).await
    }

    /// Delete a sticky note. Only allowed if owned by this PC.
    #[graphql(guard = "TokenGuard::new()")]
    async fn delete_sticky_note(&self, ctx: &Context<'_>, id: uuid::Uuid) -> FieldResult<bool> {
        let state = ctx.data::<AppState>()?;
        let fingerprint = ctx.data::<PcFingerprint>()?
            .0
            .as_deref()
            .ok_or_else(|| async_graphql::Error::new("PC fingerprint not provided"))?;

        StickyNoteService::delete(state, fingerprint, id).await
    }

    /// Delete all sticky notes for this PC.
    #[graphql(guard = "TokenGuard::new()")]
    async fn delete_all_sticky_notes(&self, ctx: &Context<'_>) -> FieldResult<bool> {
        let state = ctx.data::<AppState>()?;
        let fingerprint = ctx.data::<PcFingerprint>()?
            .0
            .as_deref()
            .ok_or_else(|| async_graphql::Error::new("PC fingerprint not provided"))?;

        StickyNoteService::delete_all(state, fingerprint).await
    }
}
