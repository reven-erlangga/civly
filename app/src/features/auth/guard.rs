use async_graphql::{Context, Error, ErrorExtensions, Guard};

use super::token::{verify_access_token, AuthBearer};
use crate::features::activation::middleware::PcFingerprint;

/// GraphQL Guard that validates JWT access token + device fingerprint match.
///
/// Attach to any authenticated query/mutation:
/// ```ignore
/// #[graphql(guard = "TokenGuard::new()")]
/// ```
pub struct TokenGuard;

impl TokenGuard {
    pub fn new() -> Self {
        TokenGuard
    }
}

impl Guard for TokenGuard {
    async fn check(&self, ctx: &Context<'_>) -> Result<(), Error> {
        // 1. Extract Authorization header from context
        let auth = ctx.data::<AuthBearer>().ok();
        let bearer = match auth.and_then(|a| a.0.as_ref()) {
            Some(b) => b,
            None => {
                return Err(make_error(
                    "UNAUTHENTICATED",
                    "Missing Authorization header. Provide: Authorization: Bearer <token>",
                ));
            }
        };

        // 2. Strip "Bearer " prefix
        let token = match bearer.strip_prefix("Bearer ") {
            Some(t) => t,
            None => {
                return Err(make_error(
                    "UNAUTHENTICATED",
                    "Invalid Authorization format. Use: Bearer <token>",
                ));
            }
        };

        // 3. Verify JWT
        let claims = match verify_access_token(token) {
            Some(c) => c,
            None => {
                // Could be expired or tampered — try to differentiate
                if let Ok(_) = jsonwebtoken::decode::<serde_json::Value>(
                    token,
                    &jsonwebtoken::DecodingKey::from_secret(
                        std::env::var("JWT_SECRET")
                            .unwrap_or_else(|_| "dev-jwt-secret-do-not-use-in-prod".to_string())
                            .as_bytes(),
                    ),
                    &{
                        let mut v = jsonwebtoken::Validation::default();
                        v.validate_exp = false;
                        v
                    },
                ) {
                    // Token exists but expired
                    return Err(make_error(
                        "TOKEN_EXPIRED",
                        "Access token has expired. Call refreshLicenseToken to get a new one.",
                    ));
                }
                return Err(make_error(
                    "UNAUTHENTICATED",
                    "Invalid or malformed access token.",
                ));
            }
        };

        // 4. Verify device fingerprint matches
        let device_fp = ctx
            .data::<PcFingerprint>()
            .ok()
            .and_then(|fp| fp.0.clone())
            .unwrap_or_default();

        if device_fp.is_empty() || device_fp != claims.fp {
            return Err(make_error(
                "UNAUTHENTICATED",
                "Device fingerprint does not match the token. Activation required.",
            ));
        }

        Ok(())
    }
}

fn make_error(code: &str, message: &str) -> Error {
    Error::new(message).extend_with(|_err, e| {
        e.set("code", code);
    })
}
