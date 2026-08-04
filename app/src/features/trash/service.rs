use super::types::TrashItem;
use crate::entity::{banner, procurement};
use crate::AppState;
use async_graphql::Result as FieldResult;
use sea_orm::*;

pub struct TrashService;

const TYPE_PROCUREMENT: &str = "procurement";
const TYPE_BANNER: &str = "banner";

impl TrashService {
    /// List all soft-deleted entities (procurements + banners) as trash items.
    pub async fn list(state: &AppState) -> FieldResult<Vec<TrashItem>> {
        let mut items = Vec::new();

        let procs = procurement::Entity::find()
            .filter(procurement::Column::DeletedAt.is_not_null())
            .order_by_desc(procurement::Column::DeletedAt)
            .all(&state.db)
            .await?;
        for p in procs {
            let deleted_at = p.deleted_at.unwrap_or_else(chrono::Utc::now);
            items.push(TrashItem {
                id: format!("{}:{}", TYPE_PROCUREMENT, p.id),
                r#type: TYPE_PROCUREMENT.to_string(),
                original_id: p.id,
                name: p.name.clone(),
                deleted_at,
            });
        }

        let banners = banner::Entity::find()
            .filter(banner::Column::DeletedAt.is_not_null())
            .order_by_desc(banner::Column::DeletedAt)
            .all(&state.db)
            .await?;
        for b in banners {
            let deleted_at = b.deleted_at.unwrap_or_else(chrono::Utc::now);
            items.push(TrashItem {
                id: format!("{}:{}", TYPE_BANNER, b.id),
                r#type: TYPE_BANNER.to_string(),
                original_id: b.id,
                name: b.title.clone(),
                deleted_at,
            });
        }

        // Most recently deleted first
        items.sort_by(|a, b| b.deleted_at.cmp(&a.deleted_at));
        Ok(items)
    }

    /// Restore a soft-deleted entity by compound id "{type}:{uuid}".
    pub async fn restore(state: &AppState, id: &str) -> FieldResult<TrashItem> {
        let (ty, uuid) = parse_id(id)?;
        match ty {
            TYPE_PROCUREMENT => {
                let m = procurement::Entity::find_by_id(uuid)
                    .one(&state.db)
                    .await?
                    .ok_or_else(|| async_graphql::Error::new("Item not found"))?;
                if m.deleted_at.is_none() {
                    return Err(async_graphql::Error::new("Item is not in trash"));
                }
                let mut am: procurement::ActiveModel = m.clone().into();
                am.deleted_at = Set(None);
                am.updated_at = Set(chrono::Utc::now());
                let updated = am.update(&state.db).await?;
                Ok(TrashItem {
                    id: format!("{}:{}", TYPE_PROCUREMENT, updated.id),
                    r#type: TYPE_PROCUREMENT.to_string(),
                    original_id: updated.id,
                    name: updated.name,
                    deleted_at: chrono::Utc::now(),
                })
            }
            TYPE_BANNER => {
                let m = banner::Entity::find_by_id(uuid)
                    .one(&state.db)
                    .await?
                    .ok_or_else(|| async_graphql::Error::new("Item not found"))?;
                if m.deleted_at.is_none() {
                    return Err(async_graphql::Error::new("Item is not in trash"));
                }
                let mut am: banner::ActiveModel = m.clone().into();
                am.deleted_at = Set(None);
                am.updated_at = Set(chrono::Utc::now());
                let updated = am.update(&state.db).await?;
                Ok(TrashItem {
                    id: format!("{}:{}", TYPE_BANNER, updated.id),
                    r#type: TYPE_BANNER.to_string(),
                    original_id: updated.id,
                    name: updated.title,
                    deleted_at: chrono::Utc::now(),
                })
            }
            _ => Err(async_graphql::Error::new("Unsupported trash type")),
        }
    }

    /// Permanently delete an entity by compound id "{type}:{uuid}".
    pub async fn permanent_delete(state: &AppState, id: &str) -> FieldResult<bool> {
        let (ty, uuid) = parse_id(id)?;
        let result = match ty {
            TYPE_PROCUREMENT => procurement::Entity::delete_by_id(uuid).exec(&state.db).await?,
            TYPE_BANNER => banner::Entity::delete_by_id(uuid).exec(&state.db).await?,
            _ => return Err(async_graphql::Error::new("Unsupported trash type")),
        };
        if result.rows_affected == 0 {
            return Err(async_graphql::Error::new("Item not found"));
        }
        Ok(true)
    }
}

fn parse_id(id: &str) -> FieldResult<(&str, uuid::Uuid)> {
    let idx = id
        .find(':')
        .ok_or_else(|| async_graphql::Error::new("Invalid trash id"))?;
    let ty = &id[..idx];
    let uuid = id[idx + 1..]
        .parse::<uuid::Uuid>()
        .map_err(|_| async_graphql::Error::new("Invalid trash id"))?;
    Ok((ty, uuid))
}
