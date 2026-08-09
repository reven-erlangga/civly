use crate::AppState;
use async_graphql::Context;
use rocket::serde::{Deserialize, Serialize};

#[derive(
    Serialize, Deserialize, Copy, Clone, Debug, sqlx::Type, PartialEq, Eq, async_graphql::Enum,
)]
#[serde(crate = "rocket::serde")]
#[sqlx(type_name = "procurement_status", rename_all = "lowercase")]
pub enum ProcurementStatus {
    #[graphql(name = "Draft")]
    Draft,
    #[graphql(name = "Active")]
    Active,
    #[graphql(name = "Completed")]
    Completed,
    #[graphql(name = "Cancelled")]
    Cancelled,
}

#[derive(
    Serialize, Deserialize, Copy, Clone, Debug, sqlx::Type, PartialEq, Eq, async_graphql::Enum,
)]
#[serde(crate = "rocket::serde")]
#[sqlx(type_name = "procurement_priority", rename_all = "lowercase")]
pub enum ProcurementPriority {
    #[graphql(name = "Low")]
    Low,
    #[graphql(name = "Medium")]
    Medium,
    #[graphql(name = "High")]
    High,
}

#[derive(Serialize, Deserialize, Clone, Debug, async_graphql::SimpleObject)]
#[serde(crate = "rocket::serde")]
pub struct ClientType {
    pub id: uuid::Uuid,
    pub name: String,
    pub description: Option<String>,
    pub created_at: Option<chrono::DateTime<chrono::Utc>>,
}

#[derive(Deserialize, Debug, async_graphql::InputObject)]
#[serde(crate = "rocket::serde")]
pub struct CreateClientTypeInput {
    pub name: String,
    pub description: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug, async_graphql::SimpleObject)]
#[serde(crate = "rocket::serde")]
pub struct Client {
    pub id: uuid::Uuid,
    pub name: String,
    pub client_type_id: Option<uuid::Uuid>,
    pub created_at: Option<chrono::DateTime<chrono::Utc>>,
}

#[derive(Deserialize, Debug, async_graphql::InputObject)]
#[serde(crate = "rocket::serde")]
pub struct CreateClientInput {
    pub name: String,
    pub client_type_id: Option<uuid::Uuid>,
}

#[derive(Serialize, Deserialize, Clone, Debug, async_graphql::SimpleObject)]
#[serde(crate = "rocket::serde")]
pub struct ProcurementType {
    pub id: uuid::Uuid,
    pub name: String,
    pub code_prefix: String,
    pub description: Option<String>,
    pub created_at: Option<chrono::DateTime<chrono::Utc>>,
}

#[derive(Deserialize, Debug, async_graphql::InputObject)]
#[serde(crate = "rocket::serde")]
pub struct CreateProcurementTypeInput {
    pub name: String,
    pub code_prefix: String,
    pub description: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug, async_graphql::SimpleObject)]
#[serde(crate = "rocket::serde")]
#[graphql(complex)]
pub struct ProcurementForm {
    pub id: uuid::Uuid,
    pub name: String,
    pub procurement_type_id: Option<uuid::Uuid>,
    #[graphql(skip)]
    pub schema: serde_json::Value,
    pub created_at: Option<chrono::DateTime<chrono::Utc>>,
}

#[async_graphql::ComplexObject]
impl ProcurementForm {
    async fn schema(&self) -> async_graphql::Json<serde_json::Value> {
        async_graphql::Json(self.schema.clone())
    }
}

#[derive(Deserialize, Debug, async_graphql::InputObject)]
#[serde(crate = "rocket::serde")]
pub struct CreateProcurementFormInput {
    pub name: String,
    pub procurement_type_id: uuid::Uuid,
    pub schema: async_graphql::Json<serde_json::Value>,
}

#[derive(Serialize, Deserialize, Clone, Debug, async_graphql::SimpleObject)]
#[serde(crate = "rocket::serde")]
#[graphql(complex)]
pub struct Officer {
    pub id: uuid::Uuid,
    pub name: String,
    pub title: Option<String>,
    pub division: Option<String>,
    #[graphql(skip)]
    pub email_contact_id: Option<uuid::Uuid>,
    #[graphql(skip)]
    pub phone_contact_id: Option<uuid::Uuid>,
    pub nip_identifier_id: Option<uuid::Uuid>,
    pub created_at: Option<chrono::DateTime<chrono::Utc>>,
}

#[async_graphql::ComplexObject]
impl Officer {
    async fn email(
        &self,
        ctx: &Context<'_>,
    ) -> async_graphql::Result<Option<crate::features::contact::types::Contact>> {
        if let Some(id) = self.email_contact_id {
            let state = ctx.data::<AppState>()?;
            use sea_orm::*;
            let row = crate::entity::contact::Entity::find_by_id(id)
                .one(&state.db)
                .await?;
            Ok(row.map(|m| crate::features::contact::types::Contact {
                id: m.id,
                censored: m.censored,
                encrypted: m.encrypted,
                r#type: m.r#type.into(),
                created_at: Some(m.created_at),
            }))
        } else {
            Ok(None)
        }
    }

    async fn phone(
        &self,
        ctx: &Context<'_>,
    ) -> async_graphql::Result<Option<crate::features::contact::types::Contact>> {
        if let Some(id) = self.phone_contact_id {
            let state = ctx.data::<AppState>()?;
            use sea_orm::*;
            let row = crate::entity::contact::Entity::find_by_id(id)
                .one(&state.db)
                .await?;
            Ok(row.map(|m| crate::features::contact::types::Contact {
                id: m.id,
                censored: m.censored,
                encrypted: m.encrypted,
                r#type: m.r#type.into(),
                created_at: Some(m.created_at),
            }))
        } else {
            Ok(None)
        }
    }
}

#[derive(Deserialize, Debug, async_graphql::InputObject)]
#[serde(crate = "rocket::serde")]
pub struct CreateOfficerInput {
    pub name: String,
    pub title: Option<String>,
    pub division: Option<String>,
    pub email: Option<String>,
    pub phone: Option<String>,
    pub nip: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug, async_graphql::SimpleObject)]
#[serde(crate = "rocket::serde")]
pub struct Material {
    pub name: String,
    pub quantity: i32,
    pub unit: String,
    pub price: f64,
}

#[derive(Deserialize, Debug, async_graphql::InputObject)]
#[serde(crate = "rocket::serde")]
pub struct MaterialInput {
    pub name: String,
    pub quantity: i32,
    pub unit: String,
    pub price: f64,
}

impl From<MaterialInput> for Material {
    fn from(m: MaterialInput) -> Self {
        Self {
            name: m.name,
            quantity: m.quantity,
            unit: m.unit,
            price: m.price,
        }
    }
}

#[derive(Serialize, Deserialize, Clone, Debug, async_graphql::SimpleObject)]
#[serde(crate = "rocket::serde")]
pub struct Milestone {
    pub name: String,
    pub description: Option<String>,
    pub target_date: chrono::NaiveDate,
    pub actual_date: Option<chrono::NaiveDate>,
    pub progress: i32,
    pub status: String,
}

#[derive(Deserialize, Debug, async_graphql::InputObject)]
#[serde(crate = "rocket::serde")]
pub struct MilestoneInput {
    pub name: String,
    pub description: Option<String>,
    pub target_date: chrono::NaiveDate,
    pub actual_date: Option<chrono::NaiveDate>,
    pub progress: i32,
    pub status: String,
}

impl From<MilestoneInput> for Milestone {
    fn from(m: MilestoneInput) -> Self {
        Self {
            name: m.name,
            description: m.description,
            target_date: m.target_date,
            actual_date: m.actual_date,
            progress: m.progress,
            status: m.status,
        }
    }
}

#[derive(Serialize, Deserialize, Clone, Debug, async_graphql::SimpleObject)]
#[serde(crate = "rocket::serde")]
#[graphql(complex)]
pub struct Procurement {
    pub id: uuid::Uuid,
    pub code: String,
    pub service_provider: Option<String>,
    pub name: String,
    pub description: Option<String>,
    pub budget: f64,
    pub deadline: Option<chrono::NaiveDate>,
    pub status: ProcurementStatus,
    #[graphql(skip)]
    pub materials: Vec<Material>,
    #[graphql(skip)]
    pub upcoming_event_ids: Vec<uuid::Uuid>,
    #[graphql(skip)]
    pub administration_document_ids: Vec<uuid::Uuid>,
    #[graphql(skip)]
    pub milestones: Vec<Milestone>,
    pub priority: ProcurementPriority,
    pub start_date: Option<chrono::NaiveDate>,
    pub category: Option<String>,
    pub currency: Option<String>,
    pub location: Option<String>,
    pub progress: Option<i32>,
    pub officer_id: Option<uuid::Uuid>,
    pub created_at: Option<chrono::DateTime<chrono::Utc>>,
    pub updated_at: Option<chrono::DateTime<chrono::Utc>>,

    // Multi-tenant additions
    pub client_id: Option<uuid::Uuid>,
    pub procurement_type_id: Option<uuid::Uuid>,
    pub procurement_form_id: Option<uuid::Uuid>,
    #[graphql(skip)]
    pub settings: serde_json::Value,
    pub notes: Option<String>,
    pub deleted_at: Option<chrono::DateTime<chrono::Utc>>,
}

#[async_graphql::ComplexObject]
impl Procurement {
    async fn materials(&self) -> Vec<Material> {
        self.materials.clone()
    }
    async fn upcoming_event_ids(&self) -> Vec<uuid::Uuid> {
        self.upcoming_event_ids.clone()
    }
    async fn administration_document_ids(&self) -> Vec<uuid::Uuid> {
        self.administration_document_ids.clone()
    }
    async fn milestones(&self) -> Vec<Milestone> {
        self.milestones.clone()
    }
    async fn settings(&self) -> async_graphql::Json<serde_json::Value> {
        async_graphql::Json(self.settings.clone())
    }

    async fn officer(&self, ctx: &Context<'_>) -> async_graphql::Result<Option<Officer>> {
        if let Some(id) = self.officer_id {
            let state = ctx.data::<AppState>()?;
            use sea_orm::EntityTrait;
            let officer = crate::entity::officer::Entity::find_by_id(id)
                .one(&state.db)
                .await?
                .map(|m| Officer {
                    id: m.id,
                    name: m.name,
                    title: m.title,
                    division: m.division,
                    email_contact_id: m.email_contact_id,
                    phone_contact_id: m.phone_contact_id,
                    nip_identifier_id: m.nip_identifier_id,
                    created_at: Some(m.created_at),
                });
            Ok(officer)
        } else {
            Ok(None)
        }
    }

    async fn client(&self, ctx: &Context<'_>) -> async_graphql::Result<Option<Client>> {
        if let Some(id) = self.client_id {
            let state = ctx.data::<AppState>()?;
            use sea_orm::*;
            let backend = state.db.get_database_backend();
            let stmt = Statement::from_sql_and_values(
                backend,
                "SELECT id, name, client_type_id, created_at FROM clients WHERE id = $1",
                vec![id.into()],
            );
            let row = state.db.query_one(stmt).await?;
            Ok(row.map(|r| Client {
                id: r.try_get_by_index::<uuid::Uuid>(0).unwrap_or_default(),
                name: r.try_get_by_index::<String>(1).unwrap_or_default(),
                client_type_id: r.try_get_by_index::<Option<uuid::Uuid>>(2).ok().flatten(),
                created_at: r
                    .try_get_by_index::<Option<chrono::DateTime<chrono::Utc>>>(3)
                    .ok()
                    .flatten(),
            }))
        } else {
            Ok(None)
        }
    }
}

#[derive(Deserialize, Debug, async_graphql::InputObject)]
#[serde(crate = "rocket::serde")]
pub struct CreateProcurementInput {
    pub service_provider: Option<String>,
    pub name: String,
    pub description: Option<String>,
    pub budget: f64,
    pub deadline: Option<chrono::NaiveDate>,
    pub start_date: Option<chrono::NaiveDate>,
    pub priority: Option<ProcurementPriority>,
    pub status: Option<ProcurementStatus>,
    pub category: Option<String>,
    pub currency: Option<String>,
    pub location: Option<String>,
    pub progress: Option<i32>,
    pub materials: Option<Vec<MaterialInput>>,
    pub upcoming_event_ids: Option<Vec<uuid::Uuid>>,
    pub administration_document_ids: Option<Vec<uuid::Uuid>>,
    pub milestones: Option<Vec<MilestoneInput>>,
    pub officer_id: Option<uuid::Uuid>,
    pub officer_name: Option<String>,
    pub officer_title: Option<String>,
    pub officer_phone: Option<String>,
    pub officer_email: Option<String>,

    // Multi-tenant additions
    pub client_id: Option<uuid::Uuid>,
    pub procurement_type_id: Option<uuid::Uuid>,
    pub procurement_form_id: Option<uuid::Uuid>,
    pub settings: Option<async_graphql::Json<serde_json::Value>>,
    pub notes: Option<String>,
}

#[derive(Deserialize, Debug, async_graphql::InputObject)]
#[serde(crate = "rocket::serde")]
pub struct UpdateProcurementInput {
    pub service_provider: Option<String>,
    pub name: Option<String>,
    pub description: Option<String>,
    pub budget: Option<f64>,
    pub deadline: Option<chrono::NaiveDate>,
    pub start_date: Option<chrono::NaiveDate>,
    pub status: Option<ProcurementStatus>,
    pub category: Option<String>,
    pub currency: Option<String>,
    pub location: Option<String>,
    pub progress: Option<i32>,
    pub materials: Option<Vec<MaterialInput>>,
    pub upcoming_event_ids: Option<Vec<uuid::Uuid>>,
    pub administration_document_ids: Option<Vec<uuid::Uuid>>,
    pub milestones: Option<Vec<MilestoneInput>>,
    pub priority: Option<ProcurementPriority>,
    pub officer_id: Option<uuid::Uuid>,
    pub officer_name: Option<String>,
    pub officer_title: Option<String>,
    pub officer_phone: Option<String>,
    pub officer_email: Option<String>,

    // Multi-tenant additions
    pub procurement_type_id: Option<uuid::Uuid>,
    pub procurement_form_id: Option<uuid::Uuid>,
    pub settings: Option<async_graphql::Json<serde_json::Value>>,
    pub notes: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct MLPWeights {
    pub w1: Vec<Vec<f64>>, // 4 x 3
    pub b1: Vec<f64>,      // 4
    pub w2: Vec<Vec<f64>>, // 3 x 4
    pub b2: Vec<f64>,      // 3
}

// ======================== PROCUREMENT DOCUMENT ========================

#[derive(Serialize, Deserialize, Clone, Debug, async_graphql::SimpleObject)]
#[serde(crate = "rocket::serde")]
#[graphql(complex)]
pub struct ProcurementDocument {
    pub id: uuid::Uuid,
    pub procurement_id: uuid::Uuid,
    pub identity: Option<String>, // imagekit file_id
    pub url: String,              // safe URL
    #[graphql(skip)]
    pub meta: serde_json::Value, // { file_name, file_size, mime_type }
    pub created_at: Option<chrono::DateTime<chrono::Utc>>,
}

#[async_graphql::ComplexObject]
impl ProcurementDocument {
    async fn meta(&self) -> async_graphql::Json<serde_json::Value> {
        async_graphql::Json(self.meta.clone())
    }

    async fn document_name(&self) -> Option<String> {
        self.meta
            .get("file_name")
            .and_then(|v| v.as_str().map(|s| s.to_string()))
    }

    async fn file_size(&self) -> Option<i64> {
        self.meta.get("file_size").and_then(|v| v.as_i64())
    }

    async fn mime_type(&self) -> Option<String> {
        self.meta
            .get("mime_type")
            .and_then(|v| v.as_str().map(|s| s.to_string()))
    }
}

#[derive(Deserialize, Debug, async_graphql::InputObject)]
#[serde(crate = "rocket::serde")]
pub struct CreateProcurementDocumentInput {
    pub identity: Option<String>,
    pub url: String,
    pub meta: async_graphql::Json<serde_json::Value>,
}

// ======================== PROCUREMENT MILESTONE ========================

#[derive(Serialize, Deserialize, Clone, Debug, async_graphql::SimpleObject)]
#[serde(crate = "rocket::serde")]
pub struct ProcurementMilestone {
    pub id: uuid::Uuid,
    pub procurement_id: uuid::Uuid,
    pub name: String,
    pub description: Option<String>,
    pub target_date: Option<chrono::NaiveDate>,
    pub actual_date: Option<chrono::NaiveDate>,
    pub progress: Option<i32>,
    pub status: Option<String>,
    pub created_at: Option<chrono::DateTime<chrono::Utc>>,
    pub updated_at: Option<chrono::DateTime<chrono::Utc>>,
}

#[derive(Deserialize, Debug, async_graphql::InputObject)]
#[serde(crate = "rocket::serde")]
pub struct CreateProcurementMilestoneInput {
    pub name: String,
    pub description: Option<String>,
    pub target_date: Option<chrono::NaiveDate>,
    pub actual_date: Option<chrono::NaiveDate>,
    pub progress: Option<i32>,
    pub status: Option<String>,
}

#[derive(Deserialize, Debug, async_graphql::InputObject)]
#[serde(crate = "rocket::serde")]
pub struct UpdateProcurementMilestoneInput {
    pub name: Option<String>,
    pub description: Option<Option<String>>,
    pub target_date: Option<Option<chrono::NaiveDate>>,
    pub actual_date: Option<Option<chrono::NaiveDate>>,
    pub progress: Option<i32>,
    pub status: Option<String>,
}

// ======================== PROCUREMENT ASSET ========================

#[derive(Serialize, Deserialize, Clone, Debug, async_graphql::SimpleObject)]
#[serde(crate = "rocket::serde")]
pub struct ProcurementAsset {
    pub id: uuid::Uuid,
    pub procurement_id: uuid::Uuid,
    pub asset_name: String,
    pub specification: Option<String>,
    pub quantity: Option<i32>,
    pub unit: Option<String>,
    pub created_at: Option<chrono::DateTime<chrono::Utc>>,
    pub updated_at: Option<chrono::DateTime<chrono::Utc>>,
}

#[derive(Deserialize, Debug, async_graphql::InputObject)]
#[serde(crate = "rocket::serde")]
pub struct CreateProcurementAssetInput {
    pub asset_name: String,
    pub specification: Option<String>,
    pub quantity: Option<i32>,
    pub unit: Option<String>,
}

#[derive(Deserialize, Debug, async_graphql::InputObject)]
#[serde(crate = "rocket::serde")]
pub struct UpdateProcurementAssetInput {
    pub asset_name: Option<String>,
    pub specification: Option<String>,
    pub quantity: Option<i32>,
    pub unit: Option<String>,
}
