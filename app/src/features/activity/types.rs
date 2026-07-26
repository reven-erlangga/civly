use crate::entity::activity;
use rocket::serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Clone, Debug, async_graphql::SimpleObject)]
#[serde(crate = "rocket::serde")]
pub struct Activity {
    pub id: uuid::Uuid,
    pub entity_id: uuid::Uuid,
    pub entity_type: String,
    pub action: String,
    pub description: String,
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
            created_at: Some(m.created_at),
        }
    }
}
