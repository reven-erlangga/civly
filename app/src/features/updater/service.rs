use super::types::{CreateReleaseInput, Release, UpdatePayload};
use crate::AppState;
use async_graphql::Result as FieldResult;
use sea_orm::*;

pub struct UpdaterService;

impl UpdaterService {
    /// Parse a dotted version string ("1.2.3") into comparable numeric parts.
    fn parse_version(v: &str) -> Vec<u64> {
        v.split('.')
            .map(|p| p.trim().parse::<u64>().unwrap_or(0))
            .collect()
    }

    /// Returns `Ordering::Greater` when `a > b`, ignoring trailing zero parts.
    pub fn compare_versions(a: &str, b: &str) -> std::cmp::Ordering {
        let av = Self::parse_version(a);
        let bv = Self::parse_version(b);
        let len = av.len().max(bv.len());
        for i in 0..len {
            let x = av.get(i).copied().unwrap_or(0);
            let y = bv.get(i).copied().unwrap_or(0);
            match x.cmp(&y) {
                std::cmp::Ordering::Equal => continue,
                other => return other,
            }
        }
        std::cmp::Ordering::Equal
    }

    /// List all releases, newest first.
    pub async fn find_all(state: &AppState) -> FieldResult<Vec<Release>> {
        let backend = state.db.get_database_backend();
        let stmt = Statement::from_string(
            backend,
            "SELECT id, version, notes, platform, url, signature, is_active, created_at, updated_at
             FROM releases ORDER BY created_at DESC".to_owned(),
        );
        let rows = state.db.query_all(stmt).await?;
        let mut list = Vec::with_capacity(rows.len());
        for r in rows {
            list.push(Release {
                id: r.try_get_by_index(0)?,
                version: r.try_get_by_index(1)?,
                notes: r.try_get_by_index(2)?,
                platform: r.try_get_by_index(3)?,
                url: r.try_get_by_index(4)?,
                signature: r.try_get_by_index(5)?,
                is_active: r.try_get_by_index(6)?,
                created_at: r.try_get_by_index(7)?,
                updated_at: r.try_get_by_index(8)?,
            });
        }
        Ok(list)
    }

    /// Create a new release.
    pub async fn create_release(
        state: &AppState,
        input: CreateReleaseInput,
    ) -> FieldResult<Release> {
        let backend = state.db.get_database_backend();
        state
            .db
            .execute(Statement::from_sql_and_values(
                backend,
                "INSERT INTO releases (id, version, notes, platform, url, signature, is_active, created_at, updated_at)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
                 RETURNING id, version, notes, platform, url, signature, is_active, created_at, updated_at",
                vec![
                    uuid::Uuid::new_v4().into(),
                    input.version.clone().into(),
                    input.notes.clone().into(),
                    input.platform.clone().into(),
                    input.url.clone().into(),
                    input.signature.clone().into(),
                    input.is_active.unwrap_or(true).into(),
                ],
            ))
            .await?;

        // Re-query the created row so we can return it.
        let stmt = Statement::from_sql_and_values(
            backend,
            "SELECT id, version, notes, platform, url, signature, is_active, created_at, updated_at
             FROM releases WHERE version = $1 AND platform = $2 ORDER BY created_at DESC LIMIT 1",
            vec![input.version.clone().into(), input.platform.clone().into()],
        );
        let row = state
            .db
            .query_one(stmt)
            .await?
            .ok_or_else(|| async_graphql::Error::new("Release not created"))?;
        Ok(Release {
            id: row.try_get_by_index(0)?,
            version: row.try_get_by_index(1)?,
            notes: row.try_get_by_index(2)?,
            platform: row.try_get_by_index(3)?,
            url: row.try_get_by_index(4)?,
            signature: row.try_get_by_index(5)?,
            is_active: row.try_get_by_index(6)?,
            created_at: row.try_get_by_index(7)?,
            updated_at: row.try_get_by_index(8)?,
        })
    }

    /// Delete a release by id.
    pub async fn delete_release(state: &AppState, id: uuid::Uuid) -> FieldResult<bool> {
        let backend = state.db.get_database_backend();
        let affected = state
            .db
            .execute(Statement::from_sql_and_values(
                backend,
                "DELETE FROM releases WHERE id = $1",
                vec![id.into()],
            ))
            .await?
            .rows_affected();
        Ok(affected > 0)
    }

    /// Find the newest active release for a platform whose version is newer than `current_version`.
    /// Returns `None` when the client is already up to date.
    pub async fn latest_for_platform(
        state: &AppState,
        platform: &str,
        current_version: &str,
    ) -> Result<Option<Release>, sea_orm::DbErr> {
        let backend = state.db.get_database_backend();
        let stmt = Statement::from_sql_and_values(
            backend,
            "SELECT id, version, notes, platform, url, signature, is_active, created_at, updated_at
             FROM releases WHERE is_active = true AND platform = $1
             ORDER BY created_at DESC LIMIT 100",
            vec![platform.into()],
        );
        let rows = state.db.query_all(stmt).await?;
        let mut best: Option<Release> = None;
        for r in rows {
            let rel = Release {
                id: r.try_get_by_index(0)?,
                version: r.try_get_by_index(1)?,
                notes: r.try_get_by_index(2)?,
                platform: r.try_get_by_index(3)?,
                url: r.try_get_by_index(4)?,
                signature: r.try_get_by_index(5)?,
                is_active: r.try_get_by_index(6)?,
                created_at: r.try_get_by_index(7)?,
                updated_at: r.try_get_by_index(8)?,
            };
            if Self::compare_versions(&rel.version, current_version) == std::cmp::Ordering::Greater {
                // Keep the highest version among candidates.
                match &best {
                    Some(b) if Self::compare_versions(&rel.version, &b.version) == std::cmp::Ordering::Less => {}
                    _ => best = Some(rel),
                }
            }
        }
        Ok(best)
    }

    /// Build the Tauri updater JSON payload for a given platform target.
    pub fn build_update_payload(rel: &Release, target: &str) -> UpdatePayload {
        let mut platforms = std::collections::HashMap::new();
        platforms.insert(
            target.to_string(),
            super::types::PlatformUpdate {
                signature: rel.signature.clone(),
                url: rel.url.clone(),
            },
        );
        UpdatePayload {
            version: rel.version.clone(),
            notes: rel.notes.clone(),
            pub_date: rel.created_at
                .map(|d| d.to_rfc3339())
                .unwrap_or_else(|| chrono::Utc::now().to_rfc3339()),
            platforms,
        }
    }
}
