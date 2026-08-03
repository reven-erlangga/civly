use crate::entity::activity;
use rocket::serde::{Deserialize, Serialize};

/// Input filter for the `allActivities` query (audit log).
#[derive(Deserialize, Clone, Debug, async_graphql::InputObject)]
#[serde(crate = "rocket::serde")]
pub struct ActivityFilterInput {
    /// Filter by action (e.g. CREATE, UPDATE, DELETE).
    pub action: Option<String>,
    /// Filter by entity type (e.g. Procurement, Milestone, ...).
    pub entity_type: Option<String>,
    /// Only activities on or after this time.
    pub created_after: Option<chrono::DateTime<chrono::Utc>>,
    /// Only activities on or before this time.
    pub created_before: Option<chrono::DateTime<chrono::Utc>>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(crate = "rocket::serde")]
pub struct Activity {
    pub id: uuid::Uuid,
    pub entity_id: uuid::Uuid,
    pub entity_type: String,
    pub action: String,
    pub description: String,
    pub procurement_id: Option<uuid::Uuid>,
    pub created_at: Option<chrono::DateTime<chrono::Utc>>,
}

impl From<activity::Model> for Activity {
    fn from(m: activity::Model) -> Self {
        Self {
            id: m.id,
            entity_id: m.entity_id,
            entity_type: m.entity_type,
            action: m.action,
            description: m.description,
            procurement_id: m.procurement_id,
            created_at: Some(m.created_at),
        }
    }
}

#[async_graphql::Object]
impl Activity {
    async fn id(&self) -> uuid::Uuid {
        self.id
    }
    async fn entity_id(&self) -> uuid::Uuid {
        self.entity_id
    }
    async fn entity_type(&self) -> &str {
        &self.entity_type
    }
    async fn action(&self) -> &str {
        &self.action
    }
    async fn description(&self) -> &str {
        &self.description
    }
    async fn procurement_id(&self) -> Option<uuid::Uuid> {
        self.procurement_id
    }
    async fn created_at(&self) -> Option<chrono::DateTime<chrono::Utc>> {
        self.created_at
    }
}
