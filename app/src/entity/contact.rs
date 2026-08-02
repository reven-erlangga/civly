use sea_orm::entity::prelude::*;
use serde::{Deserialize, Serialize};

use super::enums::ContactTypeEnum;

/// Represents a contact record (censored/encrypted companion to entity fields).
///
/// The `type` field maps to the PG enum `contact_type` (email | phone | fax).
#[derive(Clone, Debug, PartialEq, DeriveEntityModel, Serialize, Deserialize)]
#[sea_orm(table_name = "contacts")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: Uuid,
    pub censored: Option<String>,
    pub encrypted: Option<String>,
    /// contact_type enum: 'email', 'phone', or 'fax'
    #[sea_orm(column_name = "type")]
    pub r#type: ContactTypeEnum,
    pub created_at: chrono::DateTime<chrono::Utc>,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {}

impl ActiveModelBehavior for ActiveModel {}
