use sea_orm::entity::prelude::*;
use serde::{Deserialize, Serialize};

/// Represents an officer (internal stakeholder) in the system.
#[derive(Clone, Debug, PartialEq, DeriveEntityModel, Serialize, Deserialize)]
#[sea_orm(table_name = "officers")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: Uuid,
    pub name: String,
    pub title: Option<String>,
    pub division: Option<String>,
    pub email_contact_id: Option<Uuid>,
    pub phone_contact_id: Option<Uuid>,
    pub nip_identifier_id: Option<Uuid>,
    pub created_at: chrono::DateTime<chrono::Utc>,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {}

impl ActiveModelBehavior for ActiveModel {}
