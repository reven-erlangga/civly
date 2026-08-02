use serde::{Deserialize, Serialize};

// ======================== PROJECT (wraps procurement) ========================

/// A project (backed by the procurements table).
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Project {
    pub id: uuid::Uuid,
    pub code: String,
    pub name: String,
    pub description: Option<String>,
    pub budget: f64,
    pub deadline: Option<chrono::NaiveDate>,
    pub status: String,
    pub priority: String,
    pub service_provider: Option<String>,
    pub officer_id: Option<uuid::Uuid>,
    pub client_id: Option<uuid::Uuid>,
    pub procurement_type_id: Option<uuid::Uuid>,
    pub notes: Option<String>,
    pub created_at: Option<chrono::DateTime<chrono::Utc>>,
    pub updated_at: Option<chrono::DateTime<chrono::Utc>>,
}

#[async_graphql::Object]
impl Project {
    async fn id(&self) -> uuid::Uuid { self.id }
    async fn code(&self) -> &str { &self.code }
    async fn name(&self) -> &str { &self.name }
    async fn description(&self) -> Option<&str> { self.description.as_deref() }
    async fn budget(&self) -> f64 { self.budget }
    async fn deadline(&self) -> Option<chrono::NaiveDate> { self.deadline }
    async fn status(&self) -> &str { &self.status }
    async fn priority(&self) -> &str { &self.priority }
    async fn service_provider(&self) -> Option<&str> { self.service_provider.as_deref() }
    async fn officer_id(&self) -> Option<uuid::Uuid> { self.officer_id }
    async fn client_id(&self) -> Option<uuid::Uuid> { self.client_id }
    async fn procurement_type_id(&self) -> Option<uuid::Uuid> { self.procurement_type_id }
    async fn notes(&self) -> Option<&str> { self.notes.as_deref() }
    async fn created_at(&self) -> Option<chrono::DateTime<chrono::Utc>> { self.created_at }
    async fn updated_at(&self) -> Option<chrono::DateTime<chrono::Utc>> { self.updated_at }
}

// ======================== INPUT DTOs ========================

#[derive(Deserialize, Debug, async_graphql::InputObject, Clone)]
pub struct CreateProjectInput {
    pub name: String,
    pub description: Option<String>,
    pub budget: f64,
    pub deadline: Option<chrono::NaiveDate>,
    pub status: Option<String>,
    pub priority: Option<String>,
    pub service_provider: Option<String>,
    pub officer_id: Option<uuid::Uuid>,
    pub client_id: Option<uuid::Uuid>,
    pub procurement_type_id: Option<uuid::Uuid>,
    pub notes: Option<String>,
}

#[derive(Deserialize, Debug, async_graphql::InputObject, Clone)]
pub struct UpdateProjectInput {
    pub name: Option<String>,
    pub description: Option<Option<String>>,
    pub budget: Option<f64>,
    pub deadline: Option<Option<chrono::NaiveDate>>,
    pub status: Option<String>,
    pub priority: Option<String>,
    pub service_provider: Option<Option<String>>,
    pub officer_id: Option<Option<uuid::Uuid>>,
    pub client_id: Option<Option<uuid::Uuid>>,
    pub procurement_type_id: Option<Option<uuid::Uuid>>,
    pub notes: Option<Option<String>>,
}

// ======================== PROJECT DOCUMENT ========================

#[derive(Serialize, Deserialize, Clone, Debug, async_graphql::SimpleObject)]
pub struct ProjectDocument {
    pub id: uuid::Uuid,
    pub project_id: uuid::Uuid,
    pub identity: Option<String>,
    pub url: String,
    pub file_name: Option<String>,
    pub file_size: Option<i64>,
    pub mime_type: Option<String>,
    pub is_pinned: bool,
    pub share_token: Option<String>,
    pub created_at: Option<chrono::DateTime<chrono::Utc>>,
    pub updated_at: Option<chrono::DateTime<chrono::Utc>>,
}

#[derive(Deserialize, Debug, async_graphql::InputObject, Clone)]
pub struct AddProjectDocumentInput {
    pub identity: Option<String>,
    pub url: String,
    pub file_name: Option<String>,
    pub file_size: Option<i64>,
    pub mime_type: Option<String>,
}

#[derive(Deserialize, Debug, async_graphql::InputObject, Clone)]
pub struct UpdateProjectDocumentInput {
    pub file_name: Option<String>,
    pub mime_type: Option<String>,
}

#[derive(Serialize, Debug, async_graphql::SimpleObject)]
pub struct ShareProjectDocumentResult {
    pub share_token: String,
    pub share_url: String,
}
