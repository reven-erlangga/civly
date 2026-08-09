use serde::{Deserialize, Serialize};

/// Represents an uploaded file asset stored in the `assets` table.
#[derive(Serialize, Deserialize, Clone, Debug, async_graphql::SimpleObject)]
pub struct Asset {
    pub id: uuid::Uuid,
    pub name: String,
    pub file_path: String,
    pub file_size: i64,
    pub mime_type: String,
    pub url: Option<String>,
    pub created_at: Option<chrono::DateTime<chrono::Utc>>,
    pub updated_at: Option<chrono::DateTime<chrono::Utc>>,
}

/// ImageKit client-side authentication payload.
#[derive(Debug, async_graphql::SimpleObject)]
pub struct ImageKitAuth {
    pub token: String,
    pub expire: i64,
    pub signature: String,
    pub public_key: String,
}

/// Input for server-side file upload via GraphQL.
#[derive(async_graphql::InputObject)]
pub struct UploadFileInput {
    /// File content encoded as base64
    pub file_base64: String,
    /// Original file name (e.g. "screenshot.png")
    pub file_name: String,
    /// MIME type (e.g. "image/png", "application/pdf")
    pub mime_type: String,
}
