use async_trait::async_trait;
use sea_orm::*;
use uuid::Uuid;

use crate::entity::event;
use crate::entity::event::Entity as EventEntity;
use crate::repository::base::BaseRepository;
use crate::services::redis::CacheClient;
use crate::AppState;

pub struct EventRepository;

#[async_trait]
impl BaseRepository for EventRepository {
    type Entity = EventEntity;
    type ActiveModel = event::ActiveModel;

    fn entity_name() -> &'static str {
        "event"
    }

    fn db(state: &AppState) -> sea_orm::DatabaseConnection {
        state.db.clone()
    }

    fn cache(state: &AppState) -> &CacheClient {
        &state.cache
    }
}

impl EventRepository {
    pub async fn find_by_month_year(
        state: &AppState,
        month: u32,
        year: i32,
    ) -> Result<Vec<event::Model>, DbErr> {
        let start =
            chrono::DateTime::parse_from_rfc3339(&format!("{:04}-{:02}-01T00:00:00Z", year, month))
                .map_err(|_| DbErr::Custom("invalid date".into()))?
                .with_timezone(&chrono::Utc);

        let end = if month == 12 {
            chrono::DateTime::parse_from_rfc3339(&format!("{:04}-01-01T00:00:00Z", year + 1))
                .map_err(|_| DbErr::Custom("invalid date".into()))?
                .with_timezone(&chrono::Utc)
        } else {
            chrono::DateTime::parse_from_rfc3339(&format!(
                "{:04}-{:02}-01T00:00:00Z",
                year,
                month + 1
            ))
            .map_err(|_| DbErr::Custom("invalid date".into()))?
            .with_timezone(&chrono::Utc)
        };

        EventEntity::find()
            .filter(event::Column::EventDate.gte(start))
            .filter(event::Column::EventDate.lt(end))
            .all(&state.db)
            .await
    }

    pub async fn find_by_ids(state: &AppState, ids: Vec<Uuid>) -> Result<Vec<event::Model>, DbErr> {
        EventEntity::find()
            .filter(event::Column::Id.is_in(ids))
            .all(&state.db)
            .await
    }
}
