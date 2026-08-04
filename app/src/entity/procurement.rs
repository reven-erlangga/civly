use sea_orm::entity::prelude::*;
use serde::{Deserialize, Serialize};

use super::enums::{ProcurementPriorityEnum, ProcurementStatusEnum};

/// Represents a procurement/project record.
///
/// status/priority map to the PG enums `procurement_status` / `procurement_priority`.
#[derive(Clone, Debug, PartialEq, DeriveEntityModel, Serialize, Deserialize)]
#[sea_orm(table_name = "procurements")]
pub struct Model {
    #[sea_orm(primary_key, auto_increment = false)]
    pub id: Uuid,
    #[sea_orm(unique)]
    pub code: String,
    pub service_provider: Option<String>,
    pub name: String,
    pub description: Option<String>,
	#[sea_orm(column_type = "Decimal(Some((18, 2)))")]
	pub budget: sea_orm::prelude::Decimal,
    pub deadline: Option<chrono::NaiveDate>,
    pub start_date: Option<chrono::NaiveDate>,
	pub status: ProcurementStatusEnum,
    #[sea_orm(column_type = "JsonBinary")]
    pub materials: serde_json::Value,
    #[sea_orm(column_type = "JsonBinary")]
    pub upcoming_event_ids: serde_json::Value,
    #[sea_orm(column_type = "JsonBinary")]
    pub administration_document_ids: serde_json::Value,
    #[sea_orm(column_type = "JsonBinary")]
    pub milestones: serde_json::Value,
	pub priority: ProcurementPriorityEnum,
    pub category: Option<String>,
    pub currency: Option<String>,
    pub location: Option<String>,
    pub progress: Option<i32>,
    pub officer_id: Option<Uuid>,
    pub client_id: Option<Uuid>,
    pub procurement_type_id: Option<Uuid>,
    pub procurement_form_id: Option<Uuid>,
    #[sea_orm(column_type = "JsonBinary")]
    pub settings: serde_json::Value,
    pub notes: Option<String>,
    pub deleted_at: Option<chrono::DateTime<chrono::Utc>>,
    pub created_at: chrono::DateTime<chrono::Utc>,
    pub updated_at: chrono::DateTime<chrono::Utc>,
}

#[derive(Copy, Clone, Debug, EnumIter, DeriveRelation)]
pub enum Relation {}

impl ActiveModelBehavior for ActiveModel {}
