use async_trait::async_trait;

use crate::entity::contact;
use crate::entity::contact::Entity as ContactEntity;
use crate::repository::base::BaseRepository;
use crate::services::redis::CacheClient;
use crate::AppState;

pub struct ContactRepository;

#[async_trait]
impl BaseRepository for ContactRepository {
    type Entity = ContactEntity;
    type ActiveModel = contact::ActiveModel;

    fn entity_name() -> &'static str {
        "contact"
    }

    fn db(state: &AppState) -> sea_orm::DatabaseConnection {
        state.db.clone()
    }

    fn cache(state: &AppState) -> &CacheClient {
        &state.cache
    }
}
