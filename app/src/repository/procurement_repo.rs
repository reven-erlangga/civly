use async_trait::async_trait;
use sea_orm::*;
use uuid::Uuid;

use crate::entity::procurement;
use crate::entity::procurement::{Entity as Procurement, Model as ProcurementModel};
use crate::repository::base::BaseRepository;
use crate::services::redis::CacheClient;
use crate::AppState;

pub struct ProcurementRepository;

#[async_trait]
impl BaseRepository for ProcurementRepository {
    type Entity = Procurement;
    type ActiveModel = procurement::ActiveModel;

    fn entity_name() -> &'static str {
        "procurement"
    }

    fn db(state: &AppState) -> sea_orm::DatabaseConnection {
        state.db.clone()
    }

    fn cache(state: &AppState) -> &CacheClient {
        &state.cache
    }
}

impl ProcurementRepository {
    pub async fn find_by_client(
        state: &AppState,
        client_id: Uuid,
    ) -> Result<Vec<ProcurementModel>, DbErr> {
        Procurement::find()
            .filter(procurement::Column::ClientId.eq(client_id))
            .all(&state.db)
            .await
    }

    pub async fn find_by_officer(
        state: &AppState,
        officer_id: Uuid,
    ) -> Result<Vec<ProcurementModel>, DbErr> {
        Procurement::find()
            .filter(procurement::Column::OfficerId.eq(officer_id))
            .all(&state.db)
            .await
    }

    pub async fn find_by_status(
        state: &AppState,
        status: &str,
    ) -> Result<Vec<ProcurementModel>, DbErr> {
        let s = status.to_string();
        Procurement::find()
            .filter(procurement::Column::Status.eq(s))
            .all(&state.db)
            .await
    }

    pub async fn find_active_all(state: &AppState) -> Result<Vec<ProcurementModel>, DbErr> {
        Procurement::find()
            .filter(procurement::Column::DeletedAt.is_null())
            .order_by_desc(procurement::Column::CreatedAt)
            .all(&state.db)
            .await
    }

    pub async fn search(state: &AppState, query: &str) -> Result<Vec<ProcurementModel>, DbErr> {
        Procurement::find()
            .filter(
                Condition::any()
                    .add(procurement::Column::Code.contains(query))
                    .add(procurement::Column::Name.contains(query)),
            )
            .all(&state.db)
            .await
    }
}
