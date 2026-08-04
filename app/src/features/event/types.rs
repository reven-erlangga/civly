use rocket::serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Clone, Debug, async_graphql::SimpleObject)]
#[serde(crate = "rocket::serde")]
pub struct Event {
    pub id: uuid::Uuid,
    pub title: String,
    pub description: Option<String>,
    pub event_date: chrono::DateTime<chrono::Utc>,
    pub project_id: Option<uuid::Uuid>,
    pub created_at: Option<chrono::DateTime<chrono::Utc>>,
}

#[derive(Deserialize, Debug, async_graphql::InputObject)]
#[serde(crate = "rocket::serde")]
pub struct CreateEventInput {
    /// Optional client-provided ID for idempotency.
    /// If provided and an event with this ID already exists, the existing event is returned.
    pub id: Option<uuid::Uuid>,
    pub title: String,
    pub description: Option<String>,
    pub event_date: chrono::DateTime<chrono::Utc>,
    pub project_id: Option<uuid::Uuid>,
}

#[derive(Deserialize, Debug, async_graphql::InputObject)]
#[serde(crate = "rocket::serde")]
pub struct UpdateEventInput {
    pub title: Option<String>,
    pub description: Option<String>,
    pub event_date: Option<chrono::DateTime<chrono::Utc>>,
    pub project_id: Option<uuid::Uuid>,
}
