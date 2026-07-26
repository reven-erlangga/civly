use serde::Serialize;

#[derive(Debug, Serialize)]
pub struct SyncItem {
    pub id: i64,
    pub entity_type: String,
    pub action: String,
    pub payload: String,
}
