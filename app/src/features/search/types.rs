use serde::{Deserialize, Serialize};

// ======================== SEARCH RESULT ========================

/// A single result in global smart search.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct SearchResult {
    pub id: String,
    pub title: String,
    pub subtitle: Option<String>,
    pub category: String,
    pub icon: String,
    pub path: String,
}

#[async_graphql::Object]
impl SearchResult {
    async fn id(&self) -> &str { &self.id }
    async fn title(&self) -> &str { &self.title }
    async fn subtitle(&self) -> Option<&str> { self.subtitle.as_deref() }
    async fn category(&self) -> &str { &self.category }
    async fn icon(&self) -> &str { &self.icon }
    async fn path(&self) -> &str { &self.path }
}

// ======================== INPUT ========================

#[derive(Deserialize, Debug, async_graphql::InputObject, Clone)]
pub struct SmartSearchInput {
    pub query: String,
    /// Max results per category (default 5)
    pub limit_per_category: Option<i64>,
}
