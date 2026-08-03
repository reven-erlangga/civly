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

    /// If this entity belongs to a procurement, return its procurement_id.
    /// Used to associate activities with a procurement even after the entity is deleted.
    fn procurement_id(&self) -> Option<uuid::Uuid> {
        None
    }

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
            procurement_id: Set(entity.procurement_id()),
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
        // Also fetch activities whose procurement_id points to this procurement.
        // This covers sub-entity activities (e.g. documents) that were deleted from
        // the sub-table but whose activity rows still reference this procurement.
        let results = activity::Entity::find()
            .filter(
                sea_orm::Condition::any()
                    .add(activity::Column::EntityId.is_in(entity_ids))
                    .add(activity::Column::ProcurementId.eq(procurement_id)),
            )
            .order_by(activity::Column::CreatedAt, sea_orm::Order::Desc)
            .all(&state.db)
            .await?;

        Ok(results.into_iter().map(Into::into).collect())
    }

    /// Fetch all activities with pagination, ordered by newest first.
    pub async fn find_all(
        state: &AppState,
        limit: i32,
        offset: i32,
    ) -> Result<Vec<Activity>, sea_orm::DbErr> {
        let results = activity::Entity::find()
            .order_by(activity::Column::CreatedAt, sea_orm::Order::Desc)
            .limit(limit as u64)
            .offset(offset as u64)
            .all(&state.db)
            .await?;
        Ok(results.into_iter().map(Into::into).collect())
    }

    /// Fetch activities with optional server-side filters + pagination, newest first.
    pub async fn find_all_filtered(
        state: &AppState,
        filter: &super::types::ActivityFilterInput,
        limit: i32,
        offset: i32,
    ) -> Result<Vec<Activity>, sea_orm::DbErr> {
        let mut cond = sea_orm::Condition::all();
        if let Some(action) = &filter.action {
            let action = action.trim().to_uppercase();
            if !action.is_empty() {
                cond = cond.add(activity::Column::Action.eq(action));
            }
        }
        if let Some(et) = &filter.entity_type {
            let et = et.trim();
            if !et.is_empty() {
                cond = cond.add(activity::Column::EntityType.eq(et));
            }
        }
        if let Some(after) = filter.created_after {
            cond = cond.add(activity::Column::CreatedAt.gte(after));
        }
        if let Some(before) = filter.created_before {
            cond = cond.add(activity::Column::CreatedAt.lte(before));
        }

        let results = activity::Entity::find()
            .filter(cond)
            .order_by(activity::Column::CreatedAt, sea_orm::Order::Desc)
            .limit(limit as u64)
            .offset(offset as u64)
            .all(&state.db)
            .await?;
        Ok(results.into_iter().map(Into::into).collect())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::services::redis::CacheClient;

    fn get_db_url() -> String {
        std::env::var("DATABASE_URL")
            .unwrap_or_else(|_| "postgres://admin:admin@127.0.0.1:5432/civly".to_string())
    }

    fn get_redis_url() -> String {
        std::env::var("REDIS_URL")
            .unwrap_or_else(|_| "redis://127.0.0.1:6379".to_string())
    }

    async fn get_test_state() -> Option<AppState> {
        let db_url = get_db_url();
        let db = sea_orm::Database::connect(&db_url).await.ok()?;
        let redis_client = redis::Client::open(get_redis_url()).ok()?;
        let cache = CacheClient::from_env();
        let db_pool = sqlx::postgres::PgPoolOptions::new()
            .max_connections(1)
            .connect(&db_url)
            .await
            .ok()?;
        // Ensure schema exists (table created by migrations).
        crate::run_migrations(&db_pool).await;
        let mongo_client = mongodb::Client::with_uri_str("mongodb://admin:admin@127.0.0.1:27017")
            .await
            .ok()?;
        Some(AppState {
            redis_client,
            cache,
            db,
            db_pool,
            mongo_client,
        })
    }

    // Mock entity for testing
    struct TestEntity {
        id: uuid::Uuid,
        name: String,
    }

    impl ActivityLoggable for TestEntity {
        fn entity_id(&self) -> uuid::Uuid {
            self.id
        }
        fn entity_type(&self) -> &'static str {
            "TestEntity"
        }
        fn display_name(&self) -> String {
            self.name.clone()
        }
    }

    #[rocket::async_test]
    async fn test_activity_log_create() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        let entity = TestEntity {
            id: uuid::Uuid::new_v4(),
            name: "Test Create Entity".to_string(),
        };

        let activity = ActivityService::log_create(&state, &entity)
            .await
            .expect("log_create should succeed");
        assert_eq!(activity.action, "CREATE");
        assert!(activity.description.contains("Test Create Entity created"));
        eprintln!("PASS: test_activity_log_create id={}", activity.id);

        // Cleanup
        crate::entity::activity::Entity::delete_by_id(activity.id)
            .exec(&state.db)
            .await
            .expect("cleanup should succeed");
    }

    #[rocket::async_test]
    async fn test_activity_log_update() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        let old = TestEntity {
            id: uuid::Uuid::new_v4(),
            name: "Old Name".to_string(),
        };
        let new = TestEntity {
            id: old.id,
            name: "New Name".to_string(),
        };

        let activity = ActivityService::log_update(&state, &old, &new)
            .await
            .expect("log_update should succeed");
        assert_eq!(activity.action, "UPDATE");
        eprintln!("PASS: test_activity_log_update id={}", activity.id);

        crate::entity::activity::Entity::delete_by_id(activity.id)
            .exec(&state.db)
            .await
            .expect("cleanup should succeed");
    }

    #[rocket::async_test]
    async fn test_activity_log_delete() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        let entity = TestEntity {
            id: uuid::Uuid::new_v4(),
            name: "Test Delete Entity".to_string(),
        };

        let activity = ActivityService::log_delete(&state, &entity)
            .await
            .expect("log_delete should succeed");
        assert_eq!(activity.action, "DELETE");
        assert!(activity.description.contains("deleted"));
        eprintln!("PASS: test_activity_log_delete id={}", activity.id);

        crate::entity::activity::Entity::delete_by_id(activity.id)
            .exec(&state.db)
            .await
            .expect("cleanup should succeed");
    }

    #[rocket::async_test]
    async fn test_activity_find_by_entity() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        let entity = TestEntity {
            id: uuid::Uuid::new_v4(),
            name: "Find Test Entity".to_string(),
        };

        let a1 = ActivityService::log_create(&state, &entity)
            .await
            .expect("log_create should succeed");
        let a2 = ActivityService::log_delete(&state, &entity)
            .await
            .expect("log_delete should succeed");

        let results = ActivityService::find_by_entity(&state, entity.id, "TestEntity")
            .await
            .expect("find_by_entity should succeed");

        assert!(results.len() >= 2, "should find at least 2 activities");
        eprintln!("PASS: test_activity_find_by_entity found {} activities", results.len());

        crate::entity::activity::Entity::delete_by_id(a1.id)
            .exec(&state.db)
            .await
            .expect("cleanup should succeed");
        crate::entity::activity::Entity::delete_by_id(a2.id)
            .exec(&state.db)
            .await
            .expect("cleanup should succeed");
    }

    #[rocket::async_test]
    async fn test_activity_find_all_pagination() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        let entity = TestEntity {
            id: uuid::Uuid::new_v4(),
            name: "Pagination Test".to_string(),
        };

        let a1 = ActivityService::log_create(&state, &entity)
            .await
            .expect("log_create should succeed");

        let results = ActivityService::find_all(&state, 10, 0)
            .await
            .expect("find_all should succeed");
        assert!(!results.is_empty(), "should find at least 1 activity");
        eprintln!("PASS: test_activity_find_all_pagination found {} activities", results.len());

        crate::entity::activity::Entity::delete_by_id(a1.id)
            .exec(&state.db)
            .await
            .expect("cleanup should succeed");
    }

    #[rocket::async_test]
    async fn test_activity_find_all_filtered() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        let entity = TestEntity {
            id: uuid::Uuid::new_v4(),
            name: "Filtered Test".to_string(),
        };

        let a1 = ActivityService::log_create(&state, &entity)
            .await
            .expect("log_create should succeed");
        let a2 = ActivityService::log_delete(&state, &entity)
            .await
            .expect("log_delete should succeed");

        // Filter by action CREATE -> only the create activity.
        let create_filter = crate::features::activity::types::ActivityFilterInput {
            action: Some("CREATE".to_string()),
            entity_type: None,
            created_after: None,
            created_before: None,
        };
        let creates = ActivityService::find_all_filtered(&state, &create_filter, 50, 0)
            .await
            .expect("find_all_filtered should succeed");
        assert!(
            creates.iter().any(|a| a.id == a1.id),
            "create activity should appear when filtering by CREATE"
        );
        assert!(
            !creates.iter().any(|a| a.id == a2.id),
            "delete activity should not appear when filtering by CREATE"
        );

        // Filter by entity type -> should include both.
        let entity_filter = crate::features::activity::types::ActivityFilterInput {
            action: None,
            entity_type: Some("TestEntity".to_string()),
            created_after: None,
            created_before: None,
        };
        let by_entity = ActivityService::find_all_filtered(&state, &entity_filter, 50, 0)
            .await
            .expect("find_all_filtered should succeed");
        assert!(
            by_entity.iter().any(|a| a.id == a1.id) && by_entity.iter().any(|a| a.id == a2.id),
            "both activities should appear when filtering by entity type"
        );

        crate::entity::activity::Entity::delete_by_id(a1.id)
            .exec(&state.db)
            .await
            .expect("cleanup should succeed");
        crate::entity::activity::Entity::delete_by_id(a2.id)
            .exec(&state.db)
            .await
            .expect("cleanup should succeed");
        eprintln!("PASS: test_activity_find_all_filtered");
    }
}
