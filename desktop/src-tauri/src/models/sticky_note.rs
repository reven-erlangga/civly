use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct StickyNote {
    pub id: String,
    pub pc_fingerprint: String,
    pub title: String,
    pub content: String,
    pub color: Option<String>,
    pub is_store: bool,
    pub created_at: Option<String>,
    pub updated_at: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CreateStickyNotePayload {
    pub id: Option<String>,
    pub pc_fingerprint: Option<String>,
    pub title: String,
    pub content: String,
    pub color: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateStickyNotePayload {
    pub title: Option<String>,
    pub content: Option<String>,
    pub color: Option<String>,
}
