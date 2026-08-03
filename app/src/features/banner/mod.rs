pub mod controller;
pub mod rest;
pub mod service;

use crate::entity::banner;
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Clone, Debug, async_graphql::SimpleObject)]
pub struct Banner {
    pub id: uuid::Uuid,
    pub title: String,
    pub content: String,
    pub is_active: bool,
    pub meta: serde_json::Value,
    pub start_at: Option<chrono::DateTime<chrono::Utc>>,
    pub end_at: Option<chrono::DateTime<chrono::Utc>>,
    pub created_at: Option<chrono::DateTime<chrono::Utc>>,
    pub updated_at: Option<chrono::DateTime<chrono::Utc>>,
    pub deleted_at: Option<chrono::DateTime<chrono::Utc>>,
}

impl From<banner::Model> for Banner {
    fn from(m: banner::Model) -> Self {
        Self {
            id: m.id,
            title: m.title,
            content: m.content,
            is_active: m.is_active,
            meta: m.meta,
            start_at: m.start_at,
            end_at: m.end_at,
            created_at: Some(m.created_at),
            updated_at: Some(m.updated_at),
            deleted_at: m.deleted_at,
        }
    }
}

#[derive(async_graphql::InputObject)]
pub struct CreateBannerInput {
    pub title: String,
    pub content: String,
    pub is_active: Option<bool>,
    pub meta: Option<serde_json::Value>,
    pub start_at: Option<chrono::DateTime<chrono::Utc>>,
    pub end_at: Option<chrono::DateTime<chrono::Utc>>,
}

#[derive(async_graphql::InputObject)]
pub struct UpdateBannerInput {
    pub title: Option<String>,
    pub content: Option<String>,
    pub is_active: Option<bool>,
    pub meta: Option<serde_json::Value>,
    pub start_at: Option<chrono::DateTime<chrono::Utc>>,
    pub end_at: Option<chrono::DateTime<chrono::Utc>>,
}

pub use controller::{BannerMutation, BannerQuery, BannerSubscription};

#[cfg(test)]
mod tests;
