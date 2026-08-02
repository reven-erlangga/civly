use serde::{Deserialize, Serialize};

// ======================== STICKY NOTE ========================

/// A sticky note stored per PC fingerprint.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct StickyNote {
    pub id: uuid::Uuid,
    pub pc_fingerprint: String,
    pub title: String,
    pub content: String,
    pub color: Option<String>,
    pub created_at: chrono::DateTime<chrono::Utc>,
    pub updated_at: chrono::DateTime<chrono::Utc>,
}

#[async_graphql::Object]
impl StickyNote {
    async fn id(&self) -> uuid::Uuid {
        self.id
    }
    async fn pc_fingerprint(&self) -> &str {
        &self.pc_fingerprint
    }
    async fn title(&self) -> &str {
        &self.title
    }
    async fn content(&self) -> &str {
        &self.content
    }
    async fn color(&self) -> Option<&str> {
        self.color.as_deref()
    }
    async fn created_at(&self) -> chrono::DateTime<chrono::Utc> {
        self.created_at
    }
    async fn updated_at(&self) -> chrono::DateTime<chrono::Utc> {
        self.updated_at
    }
}

// ======================== INPUT DTOs ========================

#[derive(Deserialize, Debug, async_graphql::InputObject, Clone)]
pub struct CreateStickyNoteInput {
    /// Optional client-provided ID for idempotency.
    pub id: Option<uuid::Uuid>,
    pub title: String,
    pub content: String,
    pub color: Option<String>,
}

#[derive(Deserialize, Debug, async_graphql::InputObject, Clone)]
pub struct UpdateStickyNoteInput {
    pub id: uuid::Uuid,
    pub title: Option<String>,
    pub content: Option<String>,
    pub color: Option<String>,
}
