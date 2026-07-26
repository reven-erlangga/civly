/// Response from tokenLicense / refreshLicenseToken mutations.
#[derive(async_graphql::SimpleObject)]
pub struct TokenResult {
    pub status: String,
    pub access_token: Option<String>,
    pub refresh_token: Option<String>,
    pub expires_in: Option<i32>,
    pub error_code: Option<String>,
}

/// Row from the refresh_tokens table.
#[derive(Clone, Debug)]
pub struct RefreshTokenRow {
    pub id: uuid::Uuid,
    pub license_key_id: uuid::Uuid,
    pub token_hash: String,
    pub device_fingerprint: String,
    pub expires_at: chrono::DateTime<chrono::Utc>,
    pub created_at: chrono::DateTime<chrono::Utc>,
    pub revoked_at: Option<chrono::DateTime<chrono::Utc>>,
}

impl From<crate::entity::refresh_token::Model> for RefreshTokenRow {
    fn from(m: crate::entity::refresh_token::Model) -> Self {
        Self {
            id: m.id,
            license_key_id: m.license_key_id,
            token_hash: m.token_hash,
            device_fingerprint: m.device_fingerprint,
            expires_at: m.expires_at,
            created_at: m.created_at,
            revoked_at: m.revoked_at,
        }
    }
}
