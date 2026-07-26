use async_graphql::Result as FieldResult;

use super::token;
use super::types::TokenResult;
use crate::features::activation::ActivationService;
use crate::AppState;

/// Activate a license and return JWT access + refresh tokens.
pub async fn token_activate_license(
    state: &AppState,
    code: String,
    device_fingerprint: String,
    app_version: String,
    ip: Option<String>,
) -> FieldResult<TokenResult> {
    // Reuse existing activation logic
    let result = ActivationService::activate_license(
        state,
        code,
        device_fingerprint.clone(),
        app_version,
        ip,
    )
    .await?;

    if result.status != "success" {
        return Ok(TokenResult {
            status: result.status,
            access_token: None,
            refresh_token: None,
            expires_in: None,
            error_code: result.error_code,
        });
    }

    let license = match result.license {
        Some(l) => l,
        None => {
            return Ok(TokenResult {
                status: "failed".into(),
                access_token: None,
                refresh_token: None,
                expires_in: None,
                error_code: Some("activation_failed".into()),
            });
        }
    };

    // Generate JWT access token
    let access_token = token::generate_access_token(license.id, &device_fingerprint);

    // Generate and store refresh token
    let (raw_refresh, hash) = token::generate_refresh_token();
    token::store_refresh_token(state, license.id, &hash, &device_fingerprint)
        .await
        .map_err(|e| async_graphql::Error::new(format!("Failed to store refresh token: {e}")))?;

    Ok(TokenResult {
        status: "active".into(),
        access_token: Some(access_token),
        refresh_token: Some(raw_refresh),
        expires_in: Some(86400), // 24 hours in seconds
        error_code: None,
    })
}

/// Refresh an access token using a valid refresh token.
pub async fn refresh_license_token(
    state: &AppState,
    refresh_token_str: String,
) -> FieldResult<TokenResult> {
    // Consume (one-time use) the refresh token
    let rt = match token::consume_refresh_token(state, &refresh_token_str).await? {
        Some(t) => t,
        None => {
            return Ok(TokenResult {
                status: "invalid_token".into(),
                access_token: None,
                refresh_token: None,
                expires_in: None,
                error_code: Some("invalid_or_expired_refresh_token".into()),
            });
        }
    };

    // Verify the underlying license key still exists and is active
    let license = ActivationService::find_key_by_id(state, rt.license_key_id).await?;

    if license.status != "active" {
        return Ok(TokenResult {
            status: "invalid_token".into(),
            access_token: None,
            refresh_token: None,
            expires_in: None,
            error_code: Some("license_not_active".into()),
        });
    }

    // Generate new JWT access token
    let access_token = token::generate_access_token(license.id, &rt.device_fingerprint);

    // Generate and store new refresh token (token rotation)
    let (raw_refresh, hash) = token::generate_refresh_token();
    token::store_refresh_token(state, license.id, &hash, &rt.device_fingerprint)
        .await
        .map_err(|e| async_graphql::Error::new(format!("Failed to store refresh token: {e}")))?;

    Ok(TokenResult {
        status: "success".into(),
        access_token: Some(access_token),
        refresh_token: Some(raw_refresh),
        expires_in: Some(86400),
        error_code: None,
    })
}
