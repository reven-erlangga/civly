pub mod service;
pub mod types;

use crate::features::activation::{ActivationService, Tier};
use crate::features::auth::TokenGuard;
use crate::AppState;
use async_graphql::{Context, Object, Result as FieldResult};
pub use service::BackupService;
pub use types::{Backup, BackupStatus};

#[cfg(test)]
mod tests;

#[derive(Default)]
pub struct BackupQuery;

#[Object(guard = "TokenGuard::new()")]
impl BackupQuery {
    async fn backups(&self, ctx: &Context<'_>) -> FieldResult<Vec<Backup>> {
        let state = ctx.data::<AppState>()?;
        let tier = ActivationService::get_tier(state, None).await;
        if tier != Tier::Subscription {
            return Err(async_graphql::Error::new(
                "Backup and Restore is not available in Basic Tier. Please activate subscription.",
            ));
        }
        BackupService::find_all(state).await
    }
}

#[derive(Default)]
pub struct BackupMutation;

#[Object(guard = "TokenGuard::new()")]
impl BackupMutation {
    async fn trigger_backup(&self, ctx: &Context<'_>) -> FieldResult<Backup> {
        let state = ctx.data::<AppState>()?;
        let tier = ActivationService::get_tier(state, None).await;
        if tier != Tier::Subscription {
            return Err(async_graphql::Error::new(
                "Backup and Restore is not available in Basic Tier. Please activate subscription.",
            ));
        }
        BackupService::run_backup(state).await
    }

    async fn restore_backup(&self, ctx: &Context<'_>, id: uuid::Uuid) -> FieldResult<bool> {
        let state = ctx.data::<AppState>()?;
        let tier = ActivationService::get_tier(state, None).await;
        if tier != Tier::Subscription {
            return Err(async_graphql::Error::new(
                "Backup and Restore is not available in Basic Tier. Please activate subscription.",
            ));
        }
        BackupService::run_restore(state, id).await
    }
}
