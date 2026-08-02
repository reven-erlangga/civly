use crate::features::sticky_note::types::{CreateStickyNoteInput, StickyNote, UpdateStickyNoteInput};
use crate::AppState;
use async_graphql::Result as FieldResult;
use redis::AsyncCommands;
use sea_orm::ConnectionTrait;

pub struct StickyNoteService;

impl StickyNoteService {
    /// Helper: map a SeaORM QueryResult row to a StickyNote
    fn row_to_note(row: &sea_orm::QueryResult) -> Option<StickyNote> {
        Some(StickyNote {
            id: row.try_get_by_index::<uuid::Uuid>(0).ok()?,
            pc_fingerprint: row.try_get_by_index::<String>(1).ok()?,
            title: row.try_get_by_index::<String>(2).ok()?,
            content: row.try_get_by_index::<String>(3).ok()?,
            color: row.try_get_by_index::<Option<String>>(4).ok()?,
            created_at: row
                .try_get_by_index::<chrono::DateTime<chrono::Utc>>(5)
                .ok()?,
            updated_at: row
                .try_get_by_index::<chrono::DateTime<chrono::Utc>>(6)
                .ok()?,
        })
    }

    const SELECT_COLS: &'static str =
        "id, pc_fingerprint, title, content, color, created_at, updated_at";

    /// List all sticky notes for a PC fingerprint, newest first.
    pub async fn list_all(state: &AppState, fingerprint: &str) -> FieldResult<Vec<StickyNote>> {
        let backend = state.db.get_database_backend();
        let stmt = sea_orm::Statement::from_sql_and_values(
            backend,
            format!(
                "SELECT {} FROM sticky_notes WHERE pc_fingerprint = $1 ORDER BY created_at DESC",
                Self::SELECT_COLS
            ),
            vec![fingerprint.into()],
        );
        let results = state.db.query_all(stmt).await?;
        Ok(results
            .iter()
            .filter_map(|r| Self::row_to_note(r))
            .collect())
    }

    /// Fetch sticky notes with a limit, newest first.
    pub async fn list(
        state: &AppState,
        fingerprint: &str,
        limit: i64,
    ) -> FieldResult<Vec<StickyNote>> {
        let backend = state.db.get_database_backend();
        let stmt = sea_orm::Statement::from_sql_and_values(
            backend,
            format!(
                "SELECT {} FROM sticky_notes WHERE pc_fingerprint = $1 ORDER BY created_at DESC LIMIT $2",
                Self::SELECT_COLS
            ),
            vec![fingerprint.into(), limit.into()],
        );
        let results = state.db.query_all(stmt).await?;
        Ok(results
            .iter()
            .filter_map(|r| Self::row_to_note(r))
            .collect())
    }

    /// Create a sticky note tied to a PC fingerprint.
    pub async fn create(
        state: &AppState,
        fingerprint: &str,
        idempotency_key: Option<&str>,
        input: CreateStickyNoteInput,
    ) -> FieldResult<StickyNote> {
        // Redis-based idempotency check
        if let Some(key) = idempotency_key {
            let cache_key = format!("idempotency:sticky_note:{}", key);
            if let Ok(mut conn) = state.redis_client.get_multiplexed_tokio_connection().await {
                let cached_val: Result<String, redis::RedisError> = conn.get(&cache_key).await;
                if let Ok(json_str) = cached_val {
                    if let Ok(cached_note) = serde_json::from_str::<StickyNote>(&json_str) {
                        return Ok(cached_note);
                    }
                }
            }
        }

        // Idempotency: if client provided an ID, check if note already exists
        let id = match input.id {
            Some(client_id) => {
                let backend = state.db.get_database_backend();
                let check_stmt = sea_orm::Statement::from_sql_and_values(
                    backend,
                    format!(
                        "SELECT {} FROM sticky_notes WHERE id = $1",
                        Self::SELECT_COLS
                    ),
                    vec![client_id.into()],
                );
                let existing = state.db.query_one(check_stmt).await?;
                if let Some(ref row) = existing {
                    if let Some(note) = Self::row_to_note(row) {
                        return Ok(note);
                    }
                }
                client_id
            }
            None => uuid::Uuid::new_v4(),
        };

        let backend = state.db.get_database_backend();
        let stmt = sea_orm::Statement::from_sql_and_values(
            backend,
            format!(
                "INSERT INTO sticky_notes (id, pc_fingerprint, title, content, color)
                 VALUES ($1, $2, $3, $4, $5)
                 RETURNING {}",
                Self::SELECT_COLS
            ),
            vec![
                id.into(),
                fingerprint.into(),
                input.title.into(),
                input.content.into(),
                input.color.into(),
            ],
        );
        let result = state
            .db
            .query_one(stmt)
            .await?
            .ok_or_else(|| async_graphql::Error::new("Insert returned no rows"))?;
        let note = Self::row_to_note(&result)
            .ok_or_else(|| async_graphql::Error::new("Failed to map StickyNote row"))?;

        // Cache for idempotency (24h TTL)
        if let Some(key) = idempotency_key {
            let cache_key = format!("idempotency:sticky_note:{}", key);
            if let Ok(mut conn) = state.redis_client.get_multiplexed_tokio_connection().await {
                if let Ok(json_str) = serde_json::to_string(&note) {
                    let _: Result<(), redis::RedisError> =
                        conn.set_ex(&cache_key, json_str, 86400).await;
                }
            }
        }

        Ok(note)
    }

    /// Update a sticky note. Only allowed if it belongs to the given fingerprint.
    pub async fn update(
        state: &AppState,
        fingerprint: &str,
        input: UpdateStickyNoteInput,
    ) -> FieldResult<StickyNote> {
        let backend = state.db.get_database_backend();

        // Fetch existing
        let current_stmt = sea_orm::Statement::from_sql_and_values(
            backend,
            format!(
                "SELECT {} FROM sticky_notes WHERE id = $1",
                Self::SELECT_COLS
            ),
            vec![input.id.into()],
        );
        let existing = state.db.query_one(current_stmt).await?;

        let note = match existing.and_then(|r| Self::row_to_note(&r)) {
            Some(n) => n,
            None => return Err(async_graphql::Error::new("Sticky note not found.")),
        };

        if note.pc_fingerprint != fingerprint {
            return Err(async_graphql::Error::new(
                "Sticky note does not belong to this PC.",
            ));
        }

        let new_title = input.title.unwrap_or(note.title);
        let new_content = input.content.unwrap_or(note.content);
        let new_color = input.color.or(note.color);

        let stmt = sea_orm::Statement::from_sql_and_values(
            backend,
            format!(
                "UPDATE sticky_notes
                 SET title = $1, content = $2, color = $3, updated_at = NOW()
                 WHERE id = $4
                 RETURNING {}",
                Self::SELECT_COLS
            ),
            vec![
                new_title.into(),
                new_content.into(),
                new_color.into(),
                input.id.into(),
            ],
        );
        let result = state
            .db
            .query_one(stmt)
            .await?
            .ok_or_else(|| async_graphql::Error::new("Update returned no rows"))?;
        Self::row_to_note(&result)
            .ok_or_else(|| async_graphql::Error::new("Failed to map StickyNote row"))
    }

    /// Delete a sticky note. Only allowed if it belongs to the given fingerprint.
    pub async fn delete(state: &AppState, fingerprint: &str, id: uuid::Uuid) -> FieldResult<bool> {
        let backend = state.db.get_database_backend();

        // Verify ownership
        let current_stmt = sea_orm::Statement::from_sql_and_values(
            backend,
            format!(
                "SELECT {} FROM sticky_notes WHERE id = $1",
                Self::SELECT_COLS
            ),
            vec![id.into()],
        );
        let existing = state.db.query_one(current_stmt).await?;

        let note = match existing.and_then(|r| Self::row_to_note(&r)) {
            Some(n) => n,
            None => return Err(async_graphql::Error::new("Sticky note not found.")),
        };

        if note.pc_fingerprint != fingerprint {
            return Err(async_graphql::Error::new(
                "Sticky note does not belong to this PC.",
            ));
        }

        let stmt = sea_orm::Statement::from_sql_and_values(
            backend,
            "DELETE FROM sticky_notes WHERE id = $1",
            vec![id.into()],
        );
        state.db.execute(stmt).await?;
        Ok(true)
    }

    /// Delete all sticky notes for this PC fingerprint.
    pub async fn delete_all(state: &AppState, fingerprint: &str) -> FieldResult<bool> {
        let backend = state.db.get_database_backend();
        let stmt = sea_orm::Statement::from_sql_and_values(
            backend,
            "DELETE FROM sticky_notes WHERE pc_fingerprint = $1",
            vec![fingerprint.into()],
        );
        state.db.execute(stmt).await?;
        Ok(true)
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn it_works() {
        assert!(true);
    }
}
