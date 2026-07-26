use async_trait::async_trait;
use sea_orm::*;

use crate::entity::officer;
use crate::entity::officer::Entity as OfficerEntity;
use crate::repository::base::BaseRepository;
use crate::services::redis::CacheClient;
use crate::AppState;

pub struct OfficerRepository;

#[async_trait]
impl BaseRepository for OfficerRepository {
    type Entity = OfficerEntity;
    type ActiveModel = officer::ActiveModel;

    fn entity_name() -> &'static str {
        "officer"
    }

    fn db(state: &AppState) -> DatabaseConnection {
        state.db.clone()
    }

    fn cache(state: &AppState) -> &CacheClient {
        &state.cache
    }
}
