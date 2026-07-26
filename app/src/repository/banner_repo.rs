use async_trait::async_trait;
use sea_orm::*;
use uuid::Uuid;

use crate::entity::banner;
use crate::entity::banner::Entity as BannerEntity;
use crate::repository::base::BaseRepository;
use crate::services::redis::CacheClient;
use crate::AppState;

pub struct BannerRepository;

#[async_trait]
impl BaseRepository for BannerRepository {
    type Entity = BannerEntity;
    type ActiveModel = banner::ActiveModel;

    fn entity_name() -> &'static str {
        "banner"
    }

    fn db(state: &AppState) -> sea_orm::DatabaseConnection {
        state.db.clone()
    }

    fn cache(state: &AppState) -> &CacheClient {
        &state.cache
    }
}

impl BannerRepository {
    pub async fn find_active(state: &AppState) -> Result<Vec<banner::Model>, DbErr> {
        let now = chrono::Utc::now();
        BannerEntity::find()
            .filter(banner::Column::IsActive.eq(true))
            .filter(banner::Column::DeletedAt.is_null())
            .filter(banner::Column::StartAt.lte(now))
            .filter(banner::Column::EndAt.gte(now))
            .all(&state.db)
            .await
    }

    pub async fn find_by_id_active(
        state: &AppState,
        id: Uuid,
    ) -> Result<Option<banner::Model>, DbErr> {
        let now = chrono::Utc::now();
        BannerEntity::find_by_id(id)
            .filter(banner::Column::IsActive.eq(true))
            .filter(banner::Column::DeletedAt.is_null())
            .filter(banner::Column::StartAt.lte(now))
            .filter(banner::Column::EndAt.gte(now))
            .one(&state.db)
            .await
    }
}
