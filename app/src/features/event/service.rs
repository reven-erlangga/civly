use super::types::{CreateEventInput, Event};
use crate::entity::event;
use crate::features::activity::service::{ActivityLoggable, ActivityService};
use crate::AppState;
use sea_orm::*;

pub trait Eventable {
    fn event_ids(&self) -> Vec<uuid::Uuid>;
}

impl ActivityLoggable for Event {
    fn entity_id(&self) -> uuid::Uuid {
        self.id
    }
    fn entity_type(&self) -> &'static str {
        "Event"
    }
    fn display_name(&self) -> String {
        self.title.clone()
    }
}

pub struct EventService;

impl EventService {
    pub async fn create(
        state: &AppState,
        input: CreateEventInput,
    ) -> Result<Event, sea_orm::DbErr> {
        let id = uuid::Uuid::new_v4();
        let now = chrono::Utc::now();
        let model = event::ActiveModel {
            id: Set(id),
            title: Set(input.title),
            description: Set(input.description),
            event_date: Set(input.event_date),
            client_id: Set(None),
            project_id: Set(input.project_id),
            created_at: Set(now),
        };
        let result = model.insert(&state.db).await?;
        let event = Event {
            id: result.id,
            title: result.title,
            description: result.description,
            event_date: result.event_date,
            project_id: result.project_id,
            created_at: Some(result.created_at),
        };

        ActivityService::log_create(state, &event).await.ok();
        Ok(event)
    }

    pub async fn find_by_id(state: &AppState, id: uuid::Uuid) -> Result<Event, sea_orm::DbErr> {
        let result = event::Entity::find_by_id(id)
            .one(&state.db)
            .await?
            .ok_or_else(|| sea_orm::DbErr::RecordNotFound("Event not found".to_string()))?;
        Ok(Event {
            id: result.id,
            title: result.title,
            description: result.description,
            event_date: result.event_date,
            project_id: result.project_id,
            created_at: Some(result.created_at),
        })
    }

    pub async fn find_all(
        state: &AppState,
        month: Option<i32>,
        year: Option<i32>,
    ) -> Result<Vec<Event>, sea_orm::DbErr> {
        let sql = if let Some(m) = month {
            if let Some(y) = year {
                format!(
                    "SELECT id, title, description, event_date, project_id, created_at FROM events WHERE EXTRACT(MONTH FROM event_date)::int = {} AND EXTRACT(YEAR FROM event_date)::int = {} ORDER BY event_date ASC",
                    m, y
                )
            } else {
                format!(
                    "SELECT id, title, description, event_date, project_id, created_at FROM events WHERE EXTRACT(MONTH FROM event_date)::int = {} ORDER BY event_date ASC",
                    m
                )
            }
        } else if let Some(y) = year {
            format!(
                "SELECT id, title, description, event_date, project_id, created_at FROM events WHERE EXTRACT(YEAR FROM event_date)::int = {} ORDER BY event_date ASC",
                y
            )
        } else {
            "SELECT id, title, description, event_date, project_id, created_at FROM events ORDER BY event_date ASC".to_string()
        };

        let stmt = sea_orm::Statement::from_string(sea_orm::DatabaseBackend::Postgres, sql);
        let results = state.db.query_all(stmt).await?;

        Ok(results
            .into_iter()
            .map(|row| Event {
                id: row.try_get("", "id").unwrap(),
                title: row.try_get("", "title").unwrap(),
                description: row.try_get("", "description").unwrap(),
                event_date: row.try_get("", "event_date").unwrap(),
                project_id: row.try_get("", "project_id").unwrap(),
                created_at: Some(
                    row.try_get::<chrono::DateTime<chrono::Utc>>("", "created_at")
                        .unwrap(),
                ),
            })
            .collect())
    }

    pub async fn find_all_by_ids(
        state: &AppState,
        ids: &[uuid::Uuid],
    ) -> Result<Vec<Event>, sea_orm::DbErr> {
        if ids.is_empty() {
            return Ok(vec![]);
        }
        let results = event::Entity::find()
            .filter(event::Column::Id.is_in(ids.iter().copied()))
            .order_by(event::Column::EventDate, sea_orm::Order::Asc)
            .all(&state.db)
            .await?;
        Ok(results
            .into_iter()
            .map(|r| Event {
                id: r.id,
                title: r.title,
                description: r.description,
                event_date: r.event_date,
                project_id: r.project_id,
                created_at: Some(r.created_at),
            })
            .collect())
    }
}
