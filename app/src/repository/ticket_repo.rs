use async_trait::async_trait;
use sea_orm::*;

use crate::entity::ticket;
use crate::entity::ticket::Entity as TicketEntity;
use crate::repository::base::BaseRepository;
use crate::services::redis::CacheClient;
use crate::AppState;

pub struct TicketRepository;

#[async_trait]
impl BaseRepository for TicketRepository {
    type Entity = TicketEntity;
    type ActiveModel = ticket::ActiveModel;

    fn entity_name() -> &'static str {
        "ticket"
    }

    fn db(state: &AppState) -> sea_orm::DatabaseConnection {
        state.db.clone()
    }

    fn cache(state: &AppState) -> &CacheClient {
        &state.cache
    }
}

impl TicketRepository {
    pub async fn find_by_status(
        state: &AppState,
        status: &str,
    ) -> Result<Vec<ticket::Model>, DbErr> {
        let s = status.to_string();
        TicketEntity::find()
            .filter(ticket::Column::Status.eq(s))
            .all(&state.db)
            .await
    }

    pub async fn find_by_priority(
        state: &AppState,
        priority: &str,
    ) -> Result<Vec<ticket::Model>, DbErr> {
        let p = priority.to_string();
        TicketEntity::find()
            .filter(ticket::Column::Priority.eq(p))
            .all(&state.db)
            .await
    }
}
