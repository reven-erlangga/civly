use async_graphql::{InputObject, SimpleObject};

#[derive(Debug, serde::Deserialize, serde::Serialize, SimpleObject)]
pub struct UploadedDocument {
    pub file_id: String,
    pub file_name: String,
    pub file_path: String,
    pub file_url: String,
    pub file_size: i32,
    pub file_type: String,
    pub extracted_text: Option<String>,
}

#[derive(Debug, serde::Deserialize, InputObject)]
pub struct UploadedDocumentInput {
    pub file_id: String,
    pub file_name: String,
    pub file_path: String,
    pub file_url: String,
    pub file_size: i32,
    pub file_type: String,
    pub extracted_text: Option<String>,
}

#[derive(Debug, serde::Deserialize, serde::Serialize, Clone, SimpleObject)]
pub struct ChatMessage {
    pub role: String,
    pub content: String,
}
