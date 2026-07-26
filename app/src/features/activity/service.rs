use super::types::Activity;
use crate::entity::activity;
use crate::AppState;
use sea_orm::*;

/// Represents a single field change (old → new).
#[derive(Clone, Debug)]
pub struct FieldChange {
    pub field: String,
    pub from: String,
    pub to: String,
}

/// Trait for entities that can be tracked in the activity log.
///
/// # Example
/// ```ignore
/// impl ActivityLoggable for Procurement {
///     fn entity_id(&self) -> uuid::Uuid { self.id }
///     fn entity_type(&self) -> &'static str { "Procurement" }
///     fn display_name(&self) -> String { self.name.clone() }
///     fn track_changes(old: &Self, new: &Self) -> Vec<FieldChange> {
///         let mut c = FieldChange::tracker();
///         c.changed("name", &old.name, &new.name);
///         c.changed_opt("budget", &Some(old.budget.to_string()), &Some(new.budget.to_string()));
///         c.into_changes()
///     }
/// }
/// ```
pub trait ActivityLoggable {
    fn entity_id(&self) -> uuid::Uuid;
    fn entity_type(&self) -> &'static str;

    /// Human-readable name for log messages (e.g. "Server Rack Procurement").
    fn display_name(&self) -> String {
        self.entity_type().to_string()
    }

    /// Compare old vs new and return field-level changes.
    /// Default: no diff (sub-entities that don't need detailed tracking).
    fn track_changes(_old: &Self, _new: &Self) -> Vec<FieldChange> {
        vec![]
    }
}

/// Builder for collecting field changes ergonomically.
impl FieldChange {
    pub fn tracker() -> ChangeTracker {
        ChangeTracker { changes: vec![] }
    }
}

pub struct ChangeTracker {
    changes: Vec<FieldChange>,
}

impl ChangeTracker {
    /// Track a change on a String-like field.
    pub fn changed(&mut self, field: &str, old: &str, new: &str) -> &mut Self {
        if old != new {
            self.changes.push(FieldChange {
                field: field.to_string(),
                from: old.to_string(),
                to: new.to_string(),
            });
        }
        self
    }

    /// Track a change on an Option<String> field.
    pub fn changed_opt(
        &mut self,
        field: &str,
        old: &Option<String>,
        new: &Option<String>,
    ) -> &mut Self {
        if old != new {
            self.changes.push(FieldChange {
                field: field.to_string(),
                from: old.clone().unwrap_or_else(|| "—".into()),
                to: new.clone().unwrap_or_else(|| "—".into()),
            });
        }
        self
    }

    /// Track a change on a Display-able field (numbers, enums, etc.).
    pub fn changed_display<T: std::fmt::Debug + PartialEq>(
        &mut self,
        field: &str,
        old: &T,
        new: &T,
    ) -> &mut Self {
        if old != new {
            self.changes.push(FieldChange {
                field: field.to_string(),
                from: format!("{:?}", old),
                to: format!("{:?}", new),
            });
        }
        self
    }

    /// Track a change on an Option<Display> field.
    pub fn changed_opt_display<T: std::fmt::Debug + PartialEq>(
        &mut self,
        field: &str,
        old: &Option<T>,
        new: &Option<T>,
    ) -> &mut Self {
        if old != new {
            self.changes.push(FieldChange {
                field: field.to_string(),
                from: old
                    .as_ref()
                    .map(|v| format!("{:?}", v))
                    .unwrap_or_else(|| "—".into()),
                to: new
                    .as_ref()
                    .map(|v| format!("{:?}", v))
                    .unwrap_or_else(|| "—".into()),
            });
        }
        self
    }

    /// Consume and return collected changes.
    pub fn into_changes(self) -> Vec<FieldChange> {
        self.changes
    }
}

/// Format changes into a human-readable description.
pub fn format_changes(changes: &[FieldChange]) -> String {
    if changes.is_empty() {
        return "no changes".to_string();
    }
    changes
        .iter()
        .map(|c| format!("{}: {} → {}", c.field, c.from, c.to))
        .collect::<Vec<_>>()
        .join(", ")
}

pub struct ActivityService;

impl ActivityService {
    /// Log an activity with a manual description.
    pub async fn log<T: ActivityLoggable>(
        state: &AppState,
        entity: &T,
        action: &str,
        description: &str,
    ) -> Result<Activity, sea_orm::DbErr> {
        let id = uuid::Uuid::new_v4();
        let now = chrono::Utc::now();
        let model = activity::ActiveModel {
            id: Set(id),
            entity_id: Set(entity.entity_id()),
            entity_type: Set(entity.entity_type().to_string()),
            action: Set(action.to_string()),
            description: Set(description.to_string()),
            procurement_id: Set(None),
            created_at: Set(now),
        };
        let result = model.insert(&state.db).await?;
        Ok(result.into())
    }

    /// Log a CREATE activity.
    pub async fn log_create<T: ActivityLoggable>(
        state: &AppState,
        entity: &T,
    ) -> Result<Activity, sea_orm::DbErr> {
        let desc = format!("{} created", entity.display_name());
        Self::log(state, entity, "CREATE", &desc).await
    }

    /// Log an UPDATE activity with automatic field-level change tracking.
    pub async fn log_update<T: ActivityLoggable>(
        state: &AppState,
        old: &T,
        new: &T,
    ) -> Result<Activity, sea_orm::DbErr> {
        let changes = T::track_changes(old, new);
        let desc = format!(
            "{} updated: {}",
            new.display_name(),
            format_changes(&changes)
        );
        Self::log(state, new, "UPDATE", &desc).await
    }

    /// Log a DELETE activity.
    pub async fn log_delete<T: ActivityLoggable>(
        state: &AppState,
        entity: &T,
    ) -> Result<Activity, sea_orm::DbErr> {
        let desc = format!("{} deleted", entity.display_name());
        Self::log(state, entity, "DELETE", &desc).await
    }

    /// Fetch all activities for a specific entity.
    pub async fn find_by_entity(
        state: &AppState,
        entity_id: uuid::Uuid,
        entity_type: &str,
    ) -> Result<Vec<Activity>, sea_orm::DbErr> {
        let results = activity::Entity::find()
            .filter(activity::Column::EntityId.eq(entity_id))
            .filter(activity::Column::EntityType.eq(entity_type))
            .order_by(activity::Column::CreatedAt, sea_orm::Order::Desc)
            .all(&state.db)
            .await?;
        Ok(results.into_iter().map(Into::into).collect())
    }

    /// Fetch all activities for a procurement and its sub-entities (documents, milestones, assets).
    pub async fn find_by_procurement(
        state: &AppState,
        procurement_id: uuid::Uuid,
    ) -> Result<Vec<Activity>, sea_orm::DbErr> {
        use crate::entity::{
            event, procurement_asset, procurement_document, procurement_milestone,
        };

        // Collect all entity IDs that belong to this procurement
        let mut entity_ids = vec![procurement_id];

        let doc_ids = procurement_document::Entity::find()
            .filter(procurement_document::Column::ProcurementId.eq(procurement_id))
            .all(&state.db)
            .await?;
        entity_ids.extend(doc_ids.into_iter().map(|d| d.id));

        let milestone_ids = procurement_milestone::Entity::find()
            .filter(procurement_milestone::Column::ProcurementId.eq(procurement_id))
            .all(&state.db)
            .await?;
        entity_ids.extend(milestone_ids.into_iter().map(|m| m.id));

        let asset_ids = procurement_asset::Entity::find()
            .filter(procurement_asset::Column::ProcurementId.eq(procurement_id))
            .all(&state.db)
            .await?;
        entity_ids.extend(asset_ids.into_iter().map(|a| a.id));

        let project_events = event::Entity::find()
            .filter(event::Column::ProjectId.eq(Some(procurement_id)))
            .all(&state.db)
            .await?;
        entity_ids.extend(project_events.into_iter().map(|e| e.id));

        // Dapatkan juga entity_id untuk procurement itu sendiri (entity_type = 'Event')
        // serta semua entity_id yang terkait. Kita filter semua activities dimana
        // entity_id di dalam kumpulan kita.
        let results = activity::Entity::find()
            .filter(activity::Column::EntityId.is_in(entity_ids))
            .order_by(activity::Column::CreatedAt, sea_orm::Order::Desc)
            .all(&state.db)
            .await?;

        Ok(results.into_iter().map(Into::into).collect())
    }
}
