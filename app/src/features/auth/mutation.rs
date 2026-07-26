use crate::AppState;
use async_graphql::{Context, Object, Result as FieldResult};

use super::service;
use super::types::TokenResult;
use crate::features::activation::middleware::{ClientAppVersion, ClientIp, PcFingerprint};

/// Token-based auth mutations for JWT access & refresh token management.
#[derive(Default)]
pub struct TokenMutation;

#[Object]
impl TokenMutation {
    /// Activate a license and receive JWT access token + refresh token.
    /// Device fingerprint is extracted from HTTP headers automatically.
    async fn token_license(&self, ctx: &Context<'_>, code: String) -> FieldResult<TokenResult> {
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

        service::token_activate_license(state, code, device_fingerprint, app_version, ip_str).await
    }

    /// Refresh an expired access token using a valid refresh token.
    /// Returns a new access token + new refresh token (token rotation).
    async fn refresh_license_token(
        &self,
        ctx: &Context<'_>,
        refresh_token: String,
    ) -> FieldResult<TokenResult> {
        let state = ctx.data::<AppState>()?;
        service::refresh_license_token(state, refresh_token).await
    }
}
