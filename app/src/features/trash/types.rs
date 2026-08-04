use async_graphql::SimpleObject;

#[derive(Clone, Debug, SimpleObject)]
pub struct TrashItem {
    /// Compound id: "{type}:{uuid}", e.g. "procurement:xxxxxxxx-xxxx-..."
    pub id: String,
    pub r#type: String,
    pub original_id: uuid::Uuid,
    pub name: String,
    pub deleted_at: chrono::DateTime<chrono::Utc>,
}
