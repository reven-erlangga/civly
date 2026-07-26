pub mod model;

use crate::features::auth::{AuthenticatedLicense, TokenGuard};
use crate::AppState;
use async_graphql::{Context, Object, Result as FieldResult};
use model::{CreateStickyNoteInput, StickyNote, UpdateStickyNoteInput};
use sea_orm::*;

fn row_to_sticky_note(row: &sea_orm::QueryResult) -> Option<StickyNote> {
    Some(StickyNote {
        id: row.try_get_by_index::<uuid::Uuid>(0).ok()?,
        license_key_id: row.try_get_by_index::<uuid::Uuid>(1).ok()?,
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

#[derive(Default)]
pub struct StickyNoteQuery;

#[Object]
impl StickyNoteQuery {
    /// Fetch all sticky notes for the authenticated license, newest first.
    #[graphql(guard = "TokenGuard::new()")]
    async fn list_all_sticky_notes(&self, ctx: &Context<'_>) -> FieldResult<Vec<StickyNote>> {
        let state = ctx.data::<AppState>()?;
        let license_id = ctx.data::<AuthenticatedLicense>()?.0;

        let backend = state.db.get_database_backend();
        let stmt = Statement::from_sql_and_values(
            backend,
            "SELECT id, license_key_id, title, content, color, created_at, updated_at
             FROM sticky_notes
             WHERE license_key_id = $1
             ORDER BY created_at DESC",
            vec![license_id.into()],
        );
        let results = state.db.query_all(stmt).await?;
        Ok(results
            .iter()
            .filter_map(|r| row_to_sticky_note(r))
            .collect())
    }

    /// Fetch sticky notes with a limit for the authenticated license, newest first.
    #[graphql(guard = "TokenGuard::new()")]
    async fn list_sticky_notes(
        &self,
        ctx: &Context<'_>,
        limit: i64,
    ) -> FieldResult<Vec<StickyNote>> {
        let state = ctx.data::<AppState>()?;
        let license_id = ctx.data::<AuthenticatedLicense>()?.0;

        let backend = state.db.get_database_backend();
        let stmt = Statement::from_sql_and_values(
            backend,
            "SELECT id, license_key_id, title, content, color, created_at, updated_at
             FROM sticky_notes
             WHERE license_key_id = $1
             ORDER BY created_at DESC
             LIMIT $2",
            vec![license_id.into(), limit.into()],
        );
        let results = state.db.query_all(stmt).await?;
        Ok(results
            .iter()
            .filter_map(|r| row_to_sticky_note(r))
            .collect())
    }
}

#[derive(Default)]
pub struct StickyNoteMutation;

#[Object]
impl StickyNoteMutation {
    /// Create a sticky note tied to the authenticated license.
    #[graphql(guard = "TokenGuard::new()")]
    async fn create_sticky_note(
        &self,
        ctx: &Context<'_>,
        input: CreateStickyNoteInput,
    ) -> FieldResult<StickyNote> {
        let state = ctx.data::<AppState>()?;
        let license_id = ctx.data::<AuthenticatedLicense>()?.0;
        let id = uuid::Uuid::new_v4();
        let backend = state.db.get_database_backend();

        // Verify that the license key actually exists and is active
        let exists_stmt = Statement::from_sql_and_values(
            backend,
            "SELECT EXISTS(SELECT 1 FROM license_keys WHERE id = $1 AND deleted_at IS NULL) AS exists",
            vec![license_id.into()],
        );
        let exists = state
            .db
            .query_one(exists_stmt)
            .await?
            .and_then(|r| r.try_get_by_index::<bool>(0).ok())
            .unwrap_or(false);

        if !exists {
            return Err(async_graphql::Error::new(
                "License key/activation not found or inactive.",
            ));
        }

        let stmt = Statement::from_sql_and_values(
            backend,
            "INSERT INTO sticky_notes (id, license_key_id, title, content, color)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id, license_key_id, title, content, color, created_at, updated_at",
            vec![
                id.into(),
                license_id.into(),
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
        row_to_sticky_note(&result)
            .ok_or_else(|| async_graphql::Error::new("Failed to map StickyNote row"))
    }

    /// Update a sticky note. Only allowed if owned by the authenticated license.
    #[graphql(guard = "TokenGuard::new()")]
    async fn update_sticky_note(
        &self,
        ctx: &Context<'_>,
        input: UpdateStickyNoteInput,
    ) -> FieldResult<StickyNote> {
        let state = ctx.data::<AppState>()?;
        let license_id = ctx.data::<AuthenticatedLicense>()?.0;
        let backend = state.db.get_database_backend();

        // Check if sticky note exists and is owned by this license
        let current_stmt = Statement::from_sql_and_values(
            backend,
            "SELECT id, license_key_id, title, content, color, created_at, updated_at
             FROM sticky_notes WHERE id = $1",
            vec![input.id.into()],
        );
        let current = state.db.query_one(current_stmt).await?;

        let existing = match current.and_then(|r| row_to_sticky_note(&r)) {
            Some(n) => n,
            None => return Err(async_graphql::Error::new("Sticky note not found.")),
        };

        if existing.license_key_id != license_id {
            return Err(async_graphql::Error::new(
                "Sticky note does not belong to this license.",
            ));
        }

        let new_title = input.title.unwrap_or(existing.title);
        let new_content = input.content.unwrap_or(existing.content);
        let new_color = input.color.or(existing.color);

        let stmt = Statement::from_sql_and_values(
            backend,
            "UPDATE sticky_notes
             SET title = $1, content = $2, color = $3, updated_at = NOW()
             WHERE id = $4
             RETURNING id, license_key_id, title, content, color, created_at, updated_at",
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
        row_to_sticky_note(&result)
            .ok_or_else(|| async_graphql::Error::new("Failed to map StickyNote row"))
    }

    /// Delete a sticky note. Only allowed if owned by the authenticated license.
    #[graphql(guard = "TokenGuard::new()")]
    async fn delete_sticky_note(&self, ctx: &Context<'_>, id: uuid::Uuid) -> FieldResult<bool> {
        let state = ctx.data::<AppState>()?;
        let license_id = ctx.data::<AuthenticatedLicense>()?.0;
        let backend = state.db.get_database_backend();

        // Verify ownership before deleting
        let current_stmt = Statement::from_sql_and_values(
            backend,
            "SELECT id, license_key_id, title, content, color, created_at, updated_at
             FROM sticky_notes WHERE id = $1",
            vec![id.into()],
        );
        let current = state.db.query_one(current_stmt).await?;

        let existing = match current.and_then(|r| row_to_sticky_note(&r)) {
            Some(n) => n,
            None => return Err(async_graphql::Error::new("Sticky note not found.")),
        };

        if existing.license_key_id != license_id {
            return Err(async_graphql::Error::new(
                "Sticky note does not belong to this license.",
            ));
        }

        let stmt = Statement::from_sql_and_values(
            backend,
            "DELETE FROM sticky_notes WHERE id = $1",
            vec![id.into()],
        );
        state.db.execute(stmt).await?;

        Ok(true)
    }

    /// Delete all sticky notes for the authenticated license.
    #[graphql(guard = "TokenGuard::new()")]
    async fn delete_all_sticky_notes(&self, ctx: &Context<'_>) -> FieldResult<bool> {
        let state = ctx.data::<AppState>()?;
        let license_id = ctx.data::<AuthenticatedLicense>()?.0;
        let backend = state.db.get_database_backend();

        let stmt = Statement::from_sql_and_values(
            backend,
            "DELETE FROM sticky_notes WHERE license_key_id = $1",
            vec![license_id.into()],
        );
        state.db.execute(stmt).await?;

        Ok(true)
    }
}

#[cfg(test)]
mod tests;
