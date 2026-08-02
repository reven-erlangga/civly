pub mod middleware;
pub mod rest;
pub mod service;
pub mod types;

pub use middleware::{ClientAppVersion, ClientIp, PcFingerprint};
pub use service::ActivationService;
pub use types::{ActivationResult, CreateLicenseKeyInput, HeartbeatResult, LicenseKey, Tier};

use crate::features::auth::TokenGuard;
use crate::AppState;
use async_graphql::{Context, Object, Result as FieldResult};

#[derive(Default)]
pub struct ActivationQuery;

#[Object(guard = "TokenGuard::new()")]
impl ActivationQuery {
    /// List all license keys.
    async fn license_keys(&self, ctx: &Context<'_>) -> FieldResult<Vec<LicenseKey>> {
        let state = ctx.data::<AppState>()?;
        ActivationService::find_all_keys(state).await
    }

    /// Get a single license key by ID.
    async fn license_detail(&self, ctx: &Context<'_>, id: uuid::Uuid) -> FieldResult<LicenseKey> {
        let state = ctx.data::<AppState>()?;
        ActivationService::find_key_by_id(state, id).await
    }
}

#[derive(Default)]
pub struct ActivationMutation;

#[Object]
impl ActivationMutation {
    /// Admin generates a license key for a specific PC + user.
    #[graphql(guard = "TokenGuard::new()")]
    async fn generate_license_key(
        &self,
        ctx: &Context<'_>,
        input: CreateLicenseKeyInput,
    ) -> FieldResult<LicenseKey> {
        let state = ctx.data::<AppState>()?;
        ActivationService::create_license_key(state, input).await
    }

    /// Revoke a license key (soft).
    #[graphql(guard = "TokenGuard::new()")]
    async fn revoke_license_key(
        &self,
        ctx: &Context<'_>,
        id: uuid::Uuid,
    ) -> FieldResult<LicenseKey> {
        let state = ctx.data::<AppState>()?;
        ActivationService::revoke_license_key(state, id).await
    }

    /// Unbind device from a license key (clears fingerprint + tracking).
    #[graphql(guard = "TokenGuard::new()")]
    async fn unbind_license_key(
        &self,
        ctx: &Context<'_>,
        id: uuid::Uuid,
    ) -> FieldResult<LicenseKey> {
        let state = ctx.data::<AppState>()?;
        ActivationService::unbind_license_key(state, id).await
    }

    /// Client activates the license — binds device fingerprint on first call.
    /// Device fingerprint, app version, and IP are extracted from request headers
    /// (X-Machine-UUID etc → fingerprint; X-App-Version; X-IP).
    async fn activate_license(
        &self,
        ctx: &Context<'_>,
        code: String,
    ) -> FieldResult<ActivationResult> {
        let state = ctx.data::<AppState>()?;

        let device_fingerprint = ctx
            .data::<PcFingerprint>()
            .ok()
            .and_then(|fp| fp.0.clone())
            .unwrap_or_default();

        let app_version = ctx
            .data::<ClientAppVersion>()
            .ok()
            .and_then(|v| v.0.clone())
            .unwrap_or_default();

        let ip_str = ctx
            .data::<ClientIp>()
            .ok()
            .and_then(|cip| cip.0.clone())
            .or_else(|| {
                ctx.data::<std::net::SocketAddr>()
                    .ok()
                    .map(|addr| addr.ip().to_string())
            });

        ActivationService::activate_license(state, code, device_fingerprint, app_version, ip_str)
            .await
    }

    /// Client heartbeat — proves it's still alive. Must match bound fingerprint.
    /// Device fingerprint, app version, and IP are extracted from request headers.
    async fn heartbeat_license(
        &self,
        ctx: &Context<'_>,
        code: String,
    ) -> FieldResult<HeartbeatResult> {
        let state = ctx.data::<AppState>()?;

        let device_fingerprint = ctx
            .data::<PcFingerprint>()
            .ok()
            .and_then(|fp| fp.0.clone())
            .unwrap_or_default();

        let app_version = ctx
            .data::<ClientAppVersion>()
            .ok()
            .and_then(|v| v.0.clone())
            .unwrap_or_default();

        let ip_str = ctx
            .data::<ClientIp>()
            .ok()
            .and_then(|cip| cip.0.clone())
            .or_else(|| {
                ctx.data::<std::net::SocketAddr>()
                    .ok()
                    .map(|addr| addr.ip().to_string())
            });

        ActivationService::heartbeat_license(state, code, device_fingerprint, app_version, ip_str)
            .await
    }
}

#[cfg(test)]
mod tests;
