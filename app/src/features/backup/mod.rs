pub mod service;
pub mod types;

use crate::features::activation::{ActivationService, PcFingerprint, Tier};
use crate::features::auth::TokenGuard;
use crate::AppState;
use async_graphql::{Context, Object, Result as FieldResult};
pub use service::BackupService;
pub use types::{Backup, BackupStatus};

#[cfg(test)]
mod tests;

/// Extract the device fingerprint from context, or fail with a clear error.
/// Mirrors the pattern used by the Chatbot and Event premium features so that
/// only the bound (Subscription) device can access backup & restore.
async fn require_subscription(ctx: &Context<'_>) -> async_graphql::Result<()> {
    let state = ctx.data::<AppState>()?;
    let fingerprint = match ctx.data::<PcFingerprint>().ok().and_then(|f| f.0.as_deref()) {
        Some(fp) => fp,
        None => {
            return Err(async_graphql::Error::new(
                "Missing PC fingerprint. Please send X-Machine-UUID, X-CPU-ID, etc.",
            ))
        }
    };
    let tier = ActivationService::get_tier(state, Some(fingerprint)).await;
    if tier != Tier::Subscription {
        return Err(async_graphql::Error::new(
            "Backup and Restore is not available in Basic Tier. Please activate subscription.",
        ));
    }
    Ok(())
}

#[derive(Default)]
pub struct BackupQuery;

#[Object(guard = "TokenGuard::new()")]
impl BackupQuery {
    async fn backups(&self, ctx: &Context<'_>) -> FieldResult<Vec<Backup>> {
        require_subscription(ctx).await?;
        let state = ctx.data::<AppState>()?;
        BackupService::find_all(state).await
    }
}

#[derive(Default)]
pub struct BackupMutation;

#[Object(guard = "TokenGuard::new()")]
impl BackupMutation {
    async fn trigger_backup(&self, ctx: &Context<'_>) -> FieldResult<Backup> {
        require_subscription(ctx).await?;
        let state = ctx.data::<AppState>()?;
        BackupService::run_backup(state).await
    }

    async fn restore_backup(&self, ctx: &Context<'_>, id: uuid::Uuid) -> FieldResult<bool> {
        require_subscription(ctx).await?;
        let state = ctx.data::<AppState>()?;
        BackupService::run_restore(state, id).await
    }

    async fn delete_backup(&self, ctx: &Context<'_>, id: uuid::Uuid) -> FieldResult<bool> {
        require_subscription(ctx).await?;
        let state = ctx.data::<AppState>()?;
        BackupService::delete_backup(state, id).await
    }
}
