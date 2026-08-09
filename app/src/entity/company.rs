use sea_orm::entity::prelude::*;
use serde::{Deserialize, Serialize};

/// Represents a company/vendor in the system.
#[derive(Clone, Debug, PartialEq, DeriveEntityModel, Serialize, Deserialize)]
#[sea_orm(table_name = "companies")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: Uuid,
    #[sea_orm(unique)]
    pub code: Option<String>,
    pub name: String,
    pub full_address: Option<String>,
    pub email_contact_id: Option<Uuid>,
    pub phone_contact_id: Option<Uuid>,
    pub fax_contact_id: Option<Uuid>,
    pub website: Option<String>,
    pub industry: Option<String>,
    pub city: Option<String>,
    pub province: Option<String>,
    pub country: Option<String>,
    pub postal_code: Option<String>,
    pub legal_entity: Option<String>,
    pub founded_year: Option<i32>,
    pub employees_count: Option<i32>,
    pub status: Option<String>,
    pub description: Option<String>,
    pub logo: Option<String>,
    pub tax_id: Option<String>,
    pub created_at: chrono::DateTime<chrono::Utc>,
    pub updated_at: chrono::DateTime<chrono::Utc>,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {}

impl ActiveModelBehavior for ActiveModel {}
