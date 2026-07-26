use async_trait::async_trait;
use sea_orm::*;

use crate::services::redis::CacheClient;
use crate::AppState;

#[async_trait]
pub trait BaseRepository: Send + Sync {
    type Entity: EntityTrait<
        PrimaryKey: PrimaryKeyTrait<ValueType = sea_orm::prelude::Uuid>,
        Model: IntoActiveModel<Self::ActiveModel>,
    >;
    type ActiveModel: ActiveModelTrait<Entity = Self::Entity> + ActiveModelBehavior + Send;

    fn entity_name() -> &'static str;
    fn db(state: &AppState) -> sea_orm::DatabaseConnection;
    fn cache(state: &AppState) -> &CacheClient;

    /// Find all entities (no caching — add cache at service layer).
    async fn find_all(
        state: &AppState,
    ) -> Result<Vec<<Self::Entity as EntityTrait>::Model>, DbErr> {
        Self::Entity::find().all(&Self::db(state)).await
    }

    /// Find by ID (no caching — add cache at service layer).
    async fn find_by_id(
        state: &AppState,
        id: uuid::Uuid,
    ) -> Result<Option<<Self::Entity as EntityTrait>::Model>, DbErr> {
        Self::Entity::find_by_id(id).one(&Self::db(state)).await
    }

    /// Create a new record.
    async fn create(
        state: &AppState,
        model: Self::ActiveModel,
    ) -> Result<<Self::Entity as EntityTrait>::Model, DbErr> {
        let result = model.insert(&Self::db(state)).await?;
        Ok(result)
    }

    /// Update an existing record.
    async fn update(
        state: &AppState,
        model: Self::ActiveModel,
    ) -> Result<<Self::Entity as EntityTrait>::Model, DbErr> {
        let result = model.update(&Self::db(state)).await?;
        Ok(result)
    }

    /// Delete by ID.
    async fn delete(state: &AppState, id: uuid::Uuid) -> Result<bool, DbErr> {
        let result = <Self::Entity as EntityTrait>::delete_by_id(id)
            .exec(&Self::db(state))
            .await?;
        Ok(result.rows_affected > 0)
    }
}
