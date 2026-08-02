use sea_orm::entity::prelude::*;
use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, PartialEq, DeriveEntityModel, Serialize, Deserialize)]
#[sea_orm(table_name = "backups")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: Uuid,
    pub filename: String,
    pub file_path: String,
    pub file_size: i64,
    pub status: String,
    #[sea_orm(column_type = "JsonBinary")]
    pub meta: serde_json::Value,
    pub remote_url: Option<String>,
    pub created_at: Option<chrono::DateTime<chrono::Utc>>,
    pub restored_at: Option<chrono::DateTime<chrono::Utc>>,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {}

impl ActiveModelBehavior for ActiveModel {}
