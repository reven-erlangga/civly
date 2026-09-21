use serde::Serialize;

#[derive(Debug, Serialize)]
pub struct SyncItem {
    pub id: i64,
    pub entity_type: String,
    pub action: String,
    pub payload: String,
    pub idempotency_key: String,
    pub retry_count: i64,
    pub created_at: i64,
}
