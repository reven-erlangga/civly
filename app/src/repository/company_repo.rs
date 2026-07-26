use async_trait::async_trait;
use sea_orm::*;

use crate::entity::company;
use crate::entity::company::Entity as CompanyEntity;
use crate::repository::base::BaseRepository;
use crate::services::redis::CacheClient;
use crate::AppState;

pub struct CompanyRepository;

#[async_trait]
impl BaseRepository for CompanyRepository {
    type Entity = CompanyEntity;
    type ActiveModel = company::ActiveModel;

    fn entity_name() -> &'static str {
        "company"
    }

    fn db(state: &AppState) -> sea_orm::DatabaseConnection {
        state.db.clone()
    }

    fn cache(state: &AppState) -> &CacheClient {
        &state.cache
    }
}

impl CompanyRepository {
    pub async fn find_by_name(state: &AppState, name: &str) -> Result<Vec<company::Model>, DbErr> {
        CompanyEntity::find()
            .filter(company::Column::Name.contains(name))
            .all(&state.db)
            .await
    }
}
