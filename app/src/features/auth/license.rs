use rocket::request::{FromRequest, Outcome, Request};
use rocket::http::Status;

use super::token::{verify_access_token, AuthBearer};

/// Represents an authenticated request with a valid JWT.
/// Contains the license key UUID extracted from the token's `sub` claim.
#[derive(Debug, Clone)]
pub struct AuthenticatedLicense(pub uuid::Uuid);

#[rocket::async_trait]
impl<'r> FromRequest<'r> for AuthenticatedLicense {
    type Error = Status;

    async fn from_request(req: &'r Request<'_>) -> Outcome<Self, Self::Error> {
        // Extract AuthBearer from request
        let bearer = match AuthBearer::from_request(req).await {
            Outcome::Success(b) => b,
            _ => return Outcome::Forward(Status::Unauthorized),
        };

        // Strip "Bearer " prefix
        let token_str = match bearer.0 {
            Some(ref t) if t.starts_with("Bearer ") => t.strip_prefix("Bearer ").unwrap(),
            _ => return Outcome::Forward(Status::Unauthorized),
        };

        // Verify JWT and extract license key ID from sub claim
        match verify_access_token(token_str) {
            Some(claims) => Outcome::Success(AuthenticatedLicense(claims.sub)),
            None => Outcome::Forward(Status::Unauthorized),
        }
    }
}
