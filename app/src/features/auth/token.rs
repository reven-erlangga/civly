use crate::entity::refresh_token;
use crate::AppState;
use jsonwebtoken::{decode, encode, DecodingKey, EncodingKey, Header, Validation};
use rocket::request::{FromRequest, Outcome, Request};
use sea_orm::*;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

use super::types::RefreshTokenRow;

/// JWT secret — from env or dev fallback.
fn jwt_secret() -> String {
    std::env::var("JWT_SECRET").unwrap_or_else(|_| "dev-jwt-secret-do-not-use-in-prod".to_string())
}

/// Claims embedded in the access token.
#[derive(Debug, Serialize, Deserialize)]
pub struct TokenClaims {
    /// License key UUID (sub = subject)
    pub sub: uuid::Uuid,
    /// Device fingerprint bound at activation time
    pub fp: String,
    /// Expiration (UNIX timestamp in seconds)
    pub exp: usize,
    /// Issued at (UNIX timestamp in seconds)
    pub iat: usize,
}

/// Generate a signed JWT access token valid for 24 hours.
pub fn generate_access_token(license_id: uuid::Uuid, fingerprint: &str) -> String {
    let now = chrono::Utc::now().timestamp() as usize;
    let claims = TokenClaims {
        sub: license_id,
        fp: fingerprint.to_string(),
        exp: now + 86400, // 24 hours
        iat: now,
    };

    encode(
        &Header::default(),
        &claims,
        &EncodingKey::from_secret(jwt_secret().as_bytes()),
    )
    .expect("JWT encoding should not fail")
}

/// Verify and decode a JWT access token.
/// Returns `None` if the token is invalid, expired, or tampered with.
pub fn verify_access_token(token: &str) -> Option<TokenClaims> {
    decode::<TokenClaims>(
        token,
        &DecodingKey::from_secret(jwt_secret().as_bytes()),
        &Validation::default(),
    )
    .ok()
    .map(|data| data.claims)
}

/// Generate a raw refresh token (32 random hex bytes) and its SHA-256 hash.
pub fn generate_refresh_token() -> (String, String) {
    let raw: String = (0..32)
        .map(|_| {
            let idx: usize = rand::random::<usize>() % 16;
            format!("{:x}", idx)
        })
        .collect();

    let hash = hex_hash(&raw);
    (raw, hash)
}

/// SHA-256 hex digest.
pub fn hex_hash(input: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(input.as_bytes());
    format!("{:x}", hasher.finalize())
}

/// Store a refresh token row in the database.
pub async fn store_refresh_token(
    state: &AppState,
    license_key_id: uuid::Uuid,
    token_hash: &str,
    fingerprint: &str,
) -> std::result::Result<RefreshTokenRow, sea_orm::DbErr> {
    let expires_at = chrono::Utc::now() + chrono::Duration::days(30);

    let saved = refresh_token::ActiveModel {
        id: Set(uuid::Uuid::new_v4()),
        license_key_id: Set(license_key_id),
        token_hash: Set(token_hash.to_string()),
        device_fingerprint: Set(fingerprint.to_string()),
        expires_at: Set(expires_at),
        created_at: Set(chrono::Utc::now()),
        revoked_at: Set(None),
    }
    .insert(&state.db)
    .await?;

    Ok(saved.into())
}

/// Look up and consume (revoke) a refresh token by its raw string.
/// Returns the token row if found, not expired, and not already revoked.
/// The token is marked as revoked (one-time use).
pub async fn consume_refresh_token(
    state: &AppState,
    raw_token: &str,
) -> std::result::Result<Option<RefreshTokenRow>, sea_orm::DbErr> {
    let hash = hex_hash(raw_token);

    // Find token by hash, check it's still valid
    let row = refresh_token::Entity::find()
        .filter(refresh_token::Column::TokenHash.eq(&hash))
        .filter(refresh_token::Column::ExpiresAt.gt(chrono::Utc::now()))
        .filter(refresh_token::Column::RevokedAt.is_null())
        .one(&state.db)
        .await?;

    let row = match row {
        Some(r) => r,
        None => return Ok(None),
    };

    // Mark as consumed (one-time use)
    let mut active: refresh_token::ActiveModel = row.clone().into();
    active.revoked_at = Set(Some(chrono::Utc::now()));
    active.update(&state.db).await?;

    Ok(Some(row.into()))
}

/// Revoke all active refresh tokens for a given license key.
pub async fn revoke_all_refresh_tokens(
    state: &AppState,
    license_key_id: uuid::Uuid,
) -> std::result::Result<(), sea_orm::DbErr> {
    refresh_token::Entity::update_many()
        .set(refresh_token::ActiveModel {
            revoked_at: Set(Some(chrono::Utc::now())),
            ..Default::default()
        })
        .filter(refresh_token::Column::LicenseKeyId.eq(license_key_id))
        .filter(refresh_token::Column::RevokedAt.is_null())
        .exec(&state.db)
        .await?;
    Ok(())
}

/// Wrapper for the Authorization header injected into GraphQL context.
#[derive(Debug, Clone)]
pub struct AuthBearer(pub Option<String>);

#[rocket::async_trait]
impl<'r> FromRequest<'r> for AuthBearer {
    type Error = std::convert::Infallible;

    async fn from_request(req: &'r Request<'_>) -> Outcome<Self, Self::Error> {
        let bearer = req
            .headers()
            .get_one("Authorization")
            .filter(|s| !s.trim().is_empty())
            .map(|s| s.to_string());
        Outcome::Success(AuthBearer(bearer))
    }
}
