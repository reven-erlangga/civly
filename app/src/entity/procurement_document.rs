use sea_orm::entity::prelude::*;
use serde::{Deserialize, Serialize};

/// Represents a document attached to a procurement.
///
/// Uses the simplified schema with imagekit file_id, safe URL, and metadata JSON.
#[derive(Clone, Debug, PartialEq, DeriveEntityModel, Serialize, Deserialize)]
#[sea_orm(table_name = "procurement_documents")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: Uuid,
    pub procurement_id: Uuid,
    /// imagekit file_id
    pub identity: Option<String>,
    /// safe URL
    pub url: String,
    /// JSON metadata: { file_name, file_size, mime_type }
    #[sea_orm(column_type = "JsonBinary")]
    pub meta: serde_json::Value,
    pub created_at: chrono::DateTime<chrono::Utc>,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {}

impl ActiveModelBehavior for ActiveModel {}
