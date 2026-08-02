use sea_orm::entity::prelude::*;
use serde::{Deserialize, Serialize};

use super::enums::{TicketPriorityEnum, TicketStatusEnum};

#[derive(Clone, Debug, PartialEq, DeriveEntityModel, Serialize, Deserialize)]
#[sea_orm(table_name = "tickets")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: Uuid,
    pub ticket_number: Option<String>,
    pub title: String,
    pub description: Option<String>,
    pub status: TicketStatusEnum,
    pub priority: TicketPriorityEnum,
    pub company_id: Option<Uuid>,
    pub attachment_asset_ids: Vec<Uuid>,
    pub created_by: String,
    pub created_at: chrono::DateTime<chrono::Utc>,
    pub updated_at: chrono::DateTime<chrono::Utc>,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {}

impl ActiveModelBehavior for ActiveModel {}
