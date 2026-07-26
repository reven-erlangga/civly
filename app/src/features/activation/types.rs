use rocket::serde::{Deserialize, Serialize};

#[derive(async_graphql::Enum, Copy, Clone, Debug, Eq, PartialEq, Serialize, Deserialize)]
pub enum Tier {
    Basic,
    Subscription,
}

/// Flat license key — 1 key = 1 PC.
/// Admin assigns `pc_name` + `licensee_name` at generation.
/// Client fills `device_fingerprint` + tracking fields at activation.
#[derive(Serialize, Deserialize, Clone, Debug, async_graphql::SimpleObject)]
#[serde(crate = "rocket::serde")]
pub struct LicenseKey {
    pub id: uuid::Uuid,
    pub code: String,
    pub status: String,
    pub pc_name: Option<String>,
    pub licensee_name: Option<String>,
    pub notes: Option<String>,
    pub device_fingerprint: Option<String>,
    pub first_seen_at: Option<chrono::DateTime<chrono::Utc>>,
    pub last_seen_at: Option<chrono::DateTime<chrono::Utc>>,
    pub last_ip: Option<String>,
    pub last_app_version: Option<String>,
    pub issued_at: Option<chrono::DateTime<chrono::Utc>>,
    pub expires_at: Option<chrono::DateTime<chrono::Utc>>,
    pub last_used_at: Option<chrono::DateTime<chrono::Utc>>,
    pub created_at: Option<chrono::DateTime<chrono::Utc>>,
    pub updated_at: Option<chrono::DateTime<chrono::Utc>>,
    pub deleted_at: Option<chrono::DateTime<chrono::Utc>>,
}

#[derive(async_graphql::SimpleObject)]
pub struct ActivationResult {
    pub status: String,
    pub error_code: Option<String>,
    pub license: Option<LicenseKey>,
}

#[derive(async_graphql::SimpleObject)]
pub struct HeartbeatResult {
    pub status: String,
    pub error_code: Option<String>,
}

#[derive(async_graphql::InputObject, serde::Deserialize)]
pub struct CreateLicenseKeyInput {
    pub pc_name: String,
    pub licensee_name: String,
    pub notes: Option<String>,
    pub expires_at: Option<chrono::DateTime<chrono::Utc>>,
}
