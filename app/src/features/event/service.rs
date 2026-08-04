use super::types::{CreateEventInput, Event, UpdateEventInput};
use crate::entity::event;
use crate::features::activity::service::{ActivityLoggable, ActivityService};
use crate::AppState;
use redis::AsyncCommands;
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
        idempotency_key: Option<&str>,
        input: CreateEventInput,
    ) -> Result<Event, sea_orm::DbErr> {
        // Redis-based idempotency check (best-effort, non-blocking)
        if let Some(key) = idempotency_key {
            let cache_key = format!("idempotency:event:{}", key);
            if let Ok(mut conn) = state.redis_client.get_multiplexed_tokio_connection().await {
                let cached_val: Result<String, redis::RedisError> = conn.get(&cache_key).await;
                if let Ok(json_str) = cached_val {
                    if let Ok(cached_event) = serde_json::from_str::<Event>(&json_str) {
                        return Ok(cached_event);
                    }
                }
            }
        }

        // Idempotency: if client provided an ID, check if entity already exists
        let id = match input.id {
            Some(client_id) => {
                let existing = event::Entity::find_by_id(client_id)
                    .one(&state.db)
                    .await?;
                if let Some(existing_event) = existing {
                    return Ok(Event {
                        id: existing_event.id,
                        title: existing_event.title,
                        description: existing_event.description,
                        event_date: existing_event.event_date,
                        project_id: existing_event.project_id,
                        created_at: Some(existing_event.created_at),
                    });
                }
                client_id
            }
            None => uuid::Uuid::new_v4(),
        };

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

        // Cache for idempotency (24h TTL)
        if let Some(key) = idempotency_key {
            let cache_key = format!("idempotency:event:{}", key);
            if let Ok(mut conn) = state.redis_client.get_multiplexed_tokio_connection().await {
                if let Ok(json_str) = serde_json::to_string(&event) {
                    let _: Result<(), redis::RedisError> =
                        conn.set_ex(&cache_key, json_str, 86400).await;
                }
            }
        }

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

    /// Patch an existing event. Only fields provided in `input` are updated.
    /// Returns an error if no event with `id` exists.
    pub async fn update(
        state: &AppState,
        id: uuid::Uuid,
        input: UpdateEventInput,
    ) -> Result<Event, sea_orm::DbErr> {
        let existing = event::Entity::find_by_id(id)
            .one(&state.db)
            .await?
            .ok_or_else(|| sea_orm::DbErr::RecordNotFound("Event not found".to_string()))?;

        let old = Event {
            id: existing.id,
            title: existing.title.clone(),
            description: existing.description.clone(),
            event_date: existing.event_date,
            project_id: existing.project_id,
            created_at: Some(existing.created_at),
        };

        let mut active: event::ActiveModel = existing.into();
        if let Some(title) = input.title {
            active.title = Set(title);
        }
        if let Some(description) = input.description {
            active.description = Set(Some(description));
        }
        if let Some(event_date) = input.event_date {
            active.event_date = Set(event_date);
        }
        if let Some(project_id) = input.project_id {
            active.project_id = Set(Some(project_id));
        }

        let updated = active.update(&state.db).await?;
        let new = Event {
            id: updated.id,
            title: updated.title,
            description: updated.description,
            event_date: updated.event_date,
            project_id: updated.project_id,
            created_at: Some(updated.created_at),
        };
        ActivityService::log_update(state, &old, &new).await.ok();
        Ok(new)
    }

    /// Hard delete an event. Returns an error if no event with `id` exists.
    pub async fn delete(state: &AppState, id: uuid::Uuid) -> Result<bool, sea_orm::DbErr> {
        let result = event::Entity::delete_by_id(id)
            .exec(&state.db)
            .await?;
        if result.rows_affected == 0 {
            return Err(sea_orm::DbErr::RecordNotFound("Event not found".to_string()));
        }
        let removed = Event {
            id,
            title: String::new(),
            description: None,
            event_date: chrono::Utc::now(),
            project_id: None,
            created_at: None,
        };
        ActivityService::log_delete(state, &removed).await.ok();
        Ok(true)
    }
}
