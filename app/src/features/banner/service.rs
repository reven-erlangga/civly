use crate::entity::banner;
use crate::entity::banner_view;
use crate::services::sanitize::sanitize_html;
use crate::AppState;
use async_graphql::Result as FieldResult;
use sea_orm::*;

pub struct BannerService;

impl BannerService {
    /// Complex dynamic query — converted from sqlx to SeaORM Conditions
    pub async fn find_all(
        state: &AppState,
        is_active: Option<bool>,
        search: Option<String>,
    ) -> FieldResult<Vec<super::Banner>> {
        let mut condition = Condition::all().add(banner::Column::DeletedAt.is_null());

        match is_active {
            Some(true) => {
                condition = condition
                    .add(banner::Column::IsActive.eq(true))
                    .add(
                        Condition::any()
                            .add(banner::Column::StartAt.is_null())
                            .add(banner::Column::StartAt.lte(chrono::Utc::now())),
                    )
                    .add(
                        Condition::any()
                            .add(banner::Column::EndAt.is_null())
                            .add(banner::Column::EndAt.gte(chrono::Utc::now())),
                    );
            }
            Some(false) => {
                condition = condition.add(
                    Condition::any()
                        .add(banner::Column::IsActive.eq(false))
                        .add(
                            Condition::all()
                                .add(banner::Column::StartAt.is_not_null())
                                .add(banner::Column::StartAt.gt(chrono::Utc::now())),
                        )
                        .add(
                            Condition::all()
                                .add(banner::Column::EndAt.is_not_null())
                                .add(banner::Column::EndAt.lt(chrono::Utc::now())),
                        ),
                );
            }
            None => {}
        }

        if let Some(ref search_term) = search {
            let pattern = format!("%{}%", search_term);
            condition = condition.add(
                Condition::any()
                    .add(banner::Column::Title.like(&pattern))
                    .add(banner::Column::Content.like(&pattern)),
            );
        }

        let models = banner::Entity::find()
            .filter(condition)
            .order_by(banner::Column::CreatedAt, Order::Desc)
            .all(&state.db)
            .await?;

        Ok(models.into_iter().map(Into::into).collect())
    }

    /// Simple query — SeaORM
    pub async fn find_by_id(state: &AppState, id: uuid::Uuid) -> FieldResult<super::Banner> {
        let model = banner::Entity::find_by_id(id)
            .filter(banner::Column::DeletedAt.is_null())
            .one(&state.db)
            .await?
            .ok_or_else(|| async_graphql::Error::new("Banner not found"))?;
        Ok(model.into())
    }

    /// Complex query with subquery — converted from sqlx to SeaORM
    pub async fn find_active_for_client(
        state: &AppState,
        fingerprint: &str,
    ) -> FieldResult<Vec<super::Banner>> {
        // Collect IDs of banners this device has already viewed
        let viewed_ids: Vec<uuid::Uuid> = banner_view::Entity::find()
            .filter(banner_view::Column::DeviceFingerprint.eq(fingerprint))
            .all(&state.db)
            .await?
            .into_iter()
            .map(|v| v.banner_id)
            .collect();

        // Query eligible active banners
        let models = banner::Entity::find()
            .filter(banner::Column::DeletedAt.is_null())
            .filter(banner::Column::IsActive.eq(true))
            .filter(
                Condition::any()
                    .add(banner::Column::StartAt.is_null())
                    .add(banner::Column::StartAt.lte(chrono::Utc::now())),
            )
            .filter(
                Condition::any()
                    .add(banner::Column::EndAt.is_null())
                    .add(banner::Column::EndAt.gte(chrono::Utc::now())),
            )
            .order_by(banner::Column::CreatedAt, Order::Desc)
            .all(&state.db)
            .await?;

        // Filter out showOnce banners that this device has already seen
        let result: Vec<super::Banner> = models
            .into_iter()
            .filter(|b| {
                let show_once = b.meta.get("showOnce").and_then(|v| v.as_bool()).unwrap_or(false);
                if show_once && viewed_ids.contains(&b.id) {
                    return false;
                }
                true
            })
            .map(Into::into)
            .collect();

        Ok(result)
    }

    /// INSERT ON CONFLICT — raw SQL via SeaORM Statement
    pub async fn record_view(
        state: &AppState,
        banner_id: uuid::Uuid,
        fingerprint: &str,
    ) -> FieldResult<bool> {
        use sea_orm::Statement;
        let stmt = Statement::from_sql_and_values(
            state.db.get_database_backend(),
            r"INSERT INTO banner_views (banner_id, device_fingerprint) VALUES ($1, $2)
              ON CONFLICT (banner_id, device_fingerprint) DO NOTHING",
            vec![banner_id.into(), fingerprint.into()],
        );
        let result = state.db.execute(stmt).await?;
        Ok(result.rows_affected() > 0)
    }

    /// Create — SeaORM
    pub async fn create(
        state: &AppState,
        title: String,
        content: String,
        is_active: Option<bool>,
        meta: Option<serde_json::Value>,
        start_at: Option<chrono::DateTime<chrono::Utc>>,
        end_at: Option<chrono::DateTime<chrono::Utc>>,
    ) -> FieldResult<super::Banner> {
        let now = chrono::Utc::now();
        // Sanitize to prevent stored XSS
        let sanitized_title = sanitize_html(&title);
        let sanitized_content = sanitize_html(&content);
        let model = banner::ActiveModel {
            id: Set(uuid::Uuid::new_v4()),
            title: Set(sanitized_title),
            content: Set(sanitized_content),
            is_active: Set(is_active.unwrap_or(true)),
            meta: Set(meta.unwrap_or_else(|| serde_json::json!({}))),
            start_at: Set(start_at),
            end_at: Set(end_at),
            created_at: Set(now),
            updated_at: Set(now),
            deleted_at: Set(None),
        };
        let saved = model.insert(&state.db).await?;
        Ok(saved.into())
    }

    /// Update with transaction — converted from sqlx to SeaORM
    pub async fn update(
        state: &AppState,
        id: uuid::Uuid,
        title: Option<String>,
        content: Option<String>,
        is_active: Option<bool>,
        meta: Option<serde_json::Value>,
        start_at: Option<Option<chrono::DateTime<chrono::Utc>>>,
        end_at: Option<Option<chrono::DateTime<chrono::Utc>>>,
    ) -> FieldResult<super::Banner> {
        let existing = banner::Entity::find_by_id(id)
            .filter(banner::Column::DeletedAt.is_null())
            .one(&state.db)
            .await?
            .ok_or_else(|| async_graphql::Error::new("Banner not found"))?;

        let mut active: banner::ActiveModel = existing.into();
        if let Some(t) = title {
            active.title = Set(sanitize_html(&t));
        }
        if let Some(c) = content {
            active.content = Set(sanitize_html(&c));
        }
        if let Some(a) = is_active {
            active.is_active = Set(a);
        }
        if let Some(m) = meta {
            active.meta = Set(m);
        }
        if let Some(s) = start_at {
            active.start_at = Set(s);
        }
        if let Some(e) = end_at {
            active.end_at = Set(e);
        }
        active.updated_at = Set(chrono::Utc::now());

        let updated = active.update(&state.db).await?;
        Ok(updated.into())
    }

    /// Soft delete — SeaORM
    pub async fn delete(state: &AppState, id: uuid::Uuid) -> FieldResult<bool> {
        let existing = banner::Entity::find_by_id(id)
            .filter(banner::Column::DeletedAt.is_null())
            .one(&state.db)
            .await?
            .ok_or_else(|| async_graphql::Error::new("Banner not found"))?;

        let mut active: banner::ActiveModel = existing.into();
        active.deleted_at = Set(Some(chrono::Utc::now()));
        active.is_active = Set(false);
        active.updated_at = Set(chrono::Utc::now());
        active.update(&state.db).await?;
        Ok(true)
    }

    /// Toggle active — SeaORM
    pub async fn toggle_active(
        state: &AppState,
        id: uuid::Uuid,
        is_active: bool,
    ) -> FieldResult<super::Banner> {
        let existing = banner::Entity::find_by_id(id)
            .filter(banner::Column::DeletedAt.is_null())
            .one(&state.db)
            .await?
            .ok_or_else(|| async_graphql::Error::new("Banner not found"))?;

        let mut active: banner::ActiveModel = existing.into();
        active.is_active = Set(is_active);
        active.updated_at = Set(chrono::Utc::now());
        let updated = active.update(&state.db).await?;
        Ok(updated.into())
    }
}
