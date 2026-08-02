use super::{service::BannerService, Banner, CreateBannerInput, UpdateBannerInput};
use crate::features::activation::PcFingerprint;
use crate::features::auth::TokenGuard;
use crate::services::redis::CacheClient;
use crate::AppState;
use async_graphql::{Context, Object, Result as FieldResult};

#[derive(Default)]
pub struct BannerQuery;

#[Object]
impl BannerQuery {
    /// List banners with optional filters (admin). Cached 30s.
    #[graphql(guard = "TokenGuard::new()")]
    async fn banners(
        &self,
        ctx: &Context<'_>,
        is_active: Option<bool>,
        search: Option<String>,
    ) -> FieldResult<Vec<Banner>> {
        let state = ctx.data::<AppState>()?;
        let active_val = is_active
            .map(|b| b.to_string())
            .unwrap_or_else(|| "all".to_string());
        let q_val = search.clone().unwrap_or_default();
        let key = CacheClient::key_for_query("banner", &[("active", &active_val), ("q", &q_val)]);
        state
            .cache
            .get_or_set(&key, 30, || async {
                BannerService::find_all(state, is_active, search).await
            })
            .await
    }

    /// Get a single banner by ID. Cached 120s.
    #[graphql(guard = "TokenGuard::new()")]
    async fn banner(&self, ctx: &Context<'_>, id: uuid::Uuid) -> FieldResult<Banner> {
        let state = ctx.data::<AppState>()?;
        let id_str = id.to_string();
        let key = CacheClient::key_for_id("banner", &id_str);
        state
            .cache
            .get_or_set(&key, 120, || async {
                BannerService::find_by_id(state, id).await
            })
            .await
    }

    /// Active banners visible to the calling device — respects schedule + showOnce.
    /// Not cached (device-specific, view state changes frequently).
    async fn active_banners(&self, ctx: &Context<'_>) -> FieldResult<Vec<Banner>> {
        let state = ctx.data::<AppState>()?;
        let fp = ctx
            .data::<PcFingerprint>()
            .ok()
            .and_then(|f| f.0.clone())
            .unwrap_or_default();
        BannerService::find_active_for_client(state, &fp).await
    }
}

#[derive(Default)]
pub struct BannerMutation;

#[Object]
impl BannerMutation {
    #[graphql(guard = "TokenGuard::new()")]
    async fn create_banner(
        &self,
        ctx: &Context<'_>,
        input: CreateBannerInput,
    ) -> FieldResult<Banner> {
        let state = ctx.data::<AppState>()?;
        let result = BannerService::create(
            state,
            input.title,
            input.content,
            input.is_active,
            input.meta,
            input.start_at,
            input.end_at,
        )
        .await?;
        state.cache.invalidate("banner").await;
        Ok(result)
    }

    #[graphql(guard = "TokenGuard::new()")]
    async fn update_banner(
        &self,
        ctx: &Context<'_>,
        id: uuid::Uuid,
        input: UpdateBannerInput,
    ) -> FieldResult<Banner> {
        let state = ctx.data::<AppState>()?;
        let result = BannerService::update(
            state,
            id,
            input.title,
            input.content,
            input.is_active,
            input.meta,
            input.start_at.map(Some),
            input.end_at.map(Some),
        )
        .await?;
        state.cache.invalidate("banner").await;
        Ok(result)
    }

    #[graphql(guard = "TokenGuard::new()")]
    async fn delete_banner(&self, ctx: &Context<'_>, id: uuid::Uuid) -> FieldResult<bool> {
        let state = ctx.data::<AppState>()?;
        let result = BannerService::delete(state, id).await?;
        state.cache.invalidate("banner").await;
        Ok(result)
    }

    #[graphql(guard = "TokenGuard::new()")]
    async fn toggle_banner_active(
        &self,
        ctx: &Context<'_>,
        id: uuid::Uuid,
        is_active: bool,
    ) -> FieldResult<Banner> {
        let state = ctx.data::<AppState>()?;
        let result = BannerService::toggle_active(state, id, is_active).await?;
        state.cache.invalidate("banner").await;
        Ok(result)
    }

    /// Mark a banner as viewed by the calling device (for showOnce tracking).
    async fn mark_banner_viewed(
        &self,
        ctx: &Context<'_>,
        banner_id: uuid::Uuid,
    ) -> FieldResult<bool> {
        let state = ctx.data::<AppState>()?;
        let fp = ctx
            .data::<PcFingerprint>()
            .ok()
            .and_then(|f| f.0.clone())
            .unwrap_or_default();
        BannerService::record_view(state, banner_id, &fp).await
    }
}

#[derive(Default)]
pub struct BannerSubscription;

#[async_graphql::Subscription]
impl BannerSubscription {
    async fn banners_stream(
        &self,
        ctx: &Context<'_>,
        is_active: Option<bool>,
    ) -> impl async_graphql::futures_util::stream::Stream<Item = Vec<Banner>> {
        let state = ctx.data::<AppState>().cloned().unwrap();
        async_stream::stream! {
            let mut interval = tokio::time::interval(tokio::time::Duration::from_secs(5));
            loop {
                interval.tick().await;
                if let Ok(banners) = BannerService::find_all(&state, is_active, None).await {
                    yield banners;
                }
            }
        }
    }
}
