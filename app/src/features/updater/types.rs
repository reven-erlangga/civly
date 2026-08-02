use rocket::serde::{Deserialize, Serialize};

/// Release metadata exposed via GraphQL.
#[derive(Serialize, Deserialize, Clone, Debug, async_graphql::SimpleObject)]
#[serde(crate = "rocket::serde")]
pub struct Release {
    pub id: uuid::Uuid,
    pub version: String,
    pub notes: Option<String>,
    pub platform: String,
    pub url: String,
    pub signature: String,
    pub is_active: bool,
    pub created_at: Option<chrono::DateTime<chrono::Utc>>,
    pub updated_at: Option<chrono::DateTime<chrono::Utc>>,
}

impl From<crate::entity::release::Model> for Release {
    fn from(m: crate::entity::release::Model) -> Self {
        Self {
            id: m.id,
            version: m.version,
            notes: m.notes,
            platform: m.platform,
            url: m.url,
            signature: m.signature,
            is_active: m.is_active,
            created_at: Some(m.created_at),
            updated_at: Some(m.updated_at),
        }
    }
}

/// Input for creating/updating a release.
#[derive(Serialize, Deserialize, Clone, Debug, async_graphql::InputObject)]
#[serde(crate = "rocket::serde")]
pub struct CreateReleaseInput {
    pub version: String,
    pub notes: Option<String>,
    pub platform: String,
    pub url: String,
    pub signature: String,
    pub is_active: Option<bool>,
}

/// Response payload for the Tauri updater endpoint.
/// Matches the schema expected by `@tauri-apps/plugin-updater`.
#[derive(Serialize, Clone, Debug)]
#[serde(crate = "rocket::serde")]
pub struct UpdatePayload {
    pub version: String,
    pub notes: Option<String>,
    pub pub_date: String,
    pub platforms: std::collections::HashMap<String, PlatformUpdate>,
}

#[derive(Serialize, Clone, Debug)]
#[serde(crate = "rocket::serde")]
pub struct PlatformUpdate {
    pub signature: String,
    pub url: String,
}
