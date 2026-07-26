use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Clone, Debug, async_graphql::SimpleObject)]
pub struct StickyNote {
    pub id: uuid::Uuid,
    pub license_key_id: uuid::Uuid,
    pub title: String,
    pub content: String,
    pub color: Option<String>,
    pub created_at: chrono::DateTime<chrono::Utc>,
    pub updated_at: chrono::DateTime<chrono::Utc>,
}

#[derive(async_graphql::InputObject, Serialize, Deserialize)]
pub struct CreateStickyNoteInput {
    pub title: String,
    pub content: String,
    pub color: Option<String>,
}

#[derive(async_graphql::InputObject, Serialize, Deserialize)]
pub struct UpdateStickyNoteInput {
    pub id: uuid::Uuid,
    pub title: Option<String>,
    pub content: Option<String>,
    pub color: Option<String>,
}
