//! Tests for the activity feature.
//!
//! Covers the pure `ChangeTracker` / `format_changes` diffing helpers, the
//! `ActivityService` write + lookup paths, and the four `ActivityQuery`
//! GraphQL resolvers.

#[cfg(test)]
mod tests {
    use crate::features::activity::service::{format_changes, ActivityLoggable, FieldChange};
    use crate::features::activity::types::ActivityFilterInput;
    use crate::features::activity::ActivityService;
    use crate::graphql::{MutationRoot, QueryRoot, SubscriptionRoot};
    use crate::idempotency::IdempotencyKey;
    use crate::middleware::PcFingerprint;
    use crate::test_helpers::*;
    use crate::AppState;
    use async_graphql::Schema;
    use sea_orm::*;

    // ── Fixtures ─────────────────────────────────────────────────────────────

    /// Minimal entity for exercising the service without depending on a
    /// concrete domain type.
    struct TestEntity {
        id: uuid::Uuid,
        name: String,
        procurement: Option<uuid::Uuid>,
    }

    impl ActivityLoggable for TestEntity {
        fn entity_id(&self) -> uuid::Uuid {
            self.id
        }
        fn entity_type(&self) -> &'static str {
            "TestEntity"
        }
        fn procurement_id(&self) -> Option<uuid::Uuid> {
            self.procurement
        }
        fn display_name(&self) -> String {
            self.name.clone()
        }
        fn track_changes(old: &Self, new: &Self) -> Vec<FieldChange> {
            let mut t = FieldChange::tracker();
            t.changed("name", &old.name, &new.name);
            t.into_changes()
        }
    }

    fn entity(name: &str) -> TestEntity {
        TestEntity {
            id: uuid::Uuid::new_v4(),
            name: name.to_string(),
            procurement: None,
        }
    }

    async fn admin_state() -> Option<AppState> {
        let state = get_test_state().await?;
        run_test_migrations(&state).await;
        Some(state)
    }

    fn build_schema(state: AppState) -> Schema<QueryRoot, MutationRoot, SubscriptionRoot> {
        Schema::build(QueryRoot::default(), MutationRoot::default(), SubscriptionRoot::default())
            .data(state)
            .data(IdempotencyKey(None))
            .data(PcFingerprint(Some("test-fp".into())))
            .finish()
    }

    async fn purge(ids: &[uuid::Uuid], state: &AppState) {
        for id in ids {
            crate::entity::activity::Entity::delete_by_id(*id)
                .exec(&state.db)
                .await
                .expect("cleanup activity row");
        }
    }

    // ── Unit: ChangeTracker ─────────────────────────────────────────────────

    #[test]
    fn test_tracker_records_only_differing_strings() {
        let mut t = FieldChange::tracker();
        t.changed("name", "Old", "New")
            .changed("city", "Jakarta", "Jakarta");
        let changes = t.into_changes();

        assert_eq!(changes.len(), 1, "identical values must not be tracked");
        assert_eq!(changes[0].field, "name");
        assert_eq!(changes[0].from, "Old");
        assert_eq!(changes[0].to, "New");
    }

    #[test]
    fn test_tracker_changed_opt_uses_em_dash_for_none() {
        let mut t = FieldChange::tracker();
        t.changed_opt("tax_id", &Some("123".to_string()), &None);
        let changes = t.into_changes();

        assert_eq!(changes.len(), 1);
        assert_eq!(changes[0].from, "123");
        assert_eq!(changes[0].to, "—", "None renders as an em dash");

        // None → None is not a change.
        let mut t2 = FieldChange::tracker();
        t2.changed_opt("tax_id", &None, &None);
        assert!(t2.into_changes().is_empty());
    }

    #[test]
    fn test_tracker_changed_display_formats_with_debug() {
        let mut t = FieldChange::tracker();
        t.changed_display("budget", &100_i64, &250_i64)
            .changed_display("year", &2020_i64, &2020_i64);
        let changes = t.into_changes();

        assert_eq!(changes.len(), 1);
        assert_eq!(changes[0].field, "budget");
        assert_eq!(changes[0].from, "100");
        assert_eq!(changes[0].to, "250");
    }

    #[test]
    fn test_tracker_changed_opt_display_handles_none_transitions() {
        let mut t = FieldChange::tracker();
        t.changed_opt_display("priority", &None, &Some("high".to_string()));
        let changes = t.into_changes();

        assert_eq!(changes.len(), 1);
        assert_eq!(changes[0].from, "—");
        assert_eq!(changes[0].to, "\"high\"");

        let mut t2 = FieldChange::tracker();
        t2.changed_opt_display("priority", &Some("low".to_string()), &Some("low".to_string()));
        assert!(t2.into_changes().is_empty(), "equal values are not tracked");
    }

    #[test]
    fn test_tracker_preserves_insertion_order() {
        let mut t = FieldChange::tracker();
        t.changed("a", "1", "2");
        t.changed("b", "3", "4");
        t.changed("c", "5", "6");
        let fields: Vec<String> = t.into_changes().into_iter().map(|c| c.field).collect();
        assert_eq!(fields, vec!["a", "b", "c"]);
    }

    // ── Unit: format_changes ────────────────────────────────────────────────

    #[test]
    fn test_format_changes_empty_is_no_changes() {
        assert_eq!(format_changes(&[]), "no changes");
    }

    #[test]
    fn test_format_changes_joins_with_arrow_and_comma() {
        let changes = vec![
            FieldChange {
                field: "name".into(),
                from: "Old".into(),
                to: "New".into(),
            },
            FieldChange {
                field: "status".into(),
                from: "draft".into(),
                to: "active".into(),
            },
        ];
        assert_eq!(
            format_changes(&changes),
            "name: Old → New, status: draft → active"
        );
    }

    // ── Feature: ActivityService ────────────────────────────────────────────

    #[rocket::async_test]
    async fn test_activity_log_with_manual_description_and_procurement_link() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        let procurement_id = uuid::Uuid::new_v4();
        let ent = TestEntity {
            id: uuid::Uuid::new_v4(),
            name: "Manual Log Entity".to_string(),
            procurement: Some(procurement_id),
        };

        let logged = ActivityService::log(&state, &ent, "ARCHIVE", "manual description")
            .await
            .expect("log should succeed");

        assert_eq!(logged.action, "ARCHIVE");
        assert_eq!(logged.description, "manual description");
        assert_eq!(logged.entity_id, ent.id);
        assert_eq!(logged.entity_type, "TestEntity");
        assert_eq!(
            logged.procurement_id,
            Some(procurement_id),
            "procurement_id from the entity should be persisted"
        );

        purge(&[logged.id], &state).await;
    }

    #[rocket::async_test]
    async fn test_activity_find_by_procurement_matches_entity_id_and_procurement_id() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        let procurement_id = uuid::Uuid::new_v4();

        // 1) Activity whose entity_id IS the procurement (a sub-entity case).
        let direct = ActivityService::log(
            &state,
            &TestEntity {
                id: procurement_id,
                name: "Direct".into(),
                procurement: None,
            },
            "CREATE",
            "direct hit",
        )
        .await
        .expect("log direct");

        // 2) Activity on a child entity, linked via procurement_id.
        let child = ActivityService::log(
            &state,
            &TestEntity {
                id: uuid::Uuid::new_v4(),
                name: "Child".into(),
                procurement: Some(procurement_id),
            },
            "UPDATE",
            "child hit",
        )
        .await
        .expect("log child");

        // 3) Unrelated activity that must NOT show up.
        let unrelated = ActivityService::log(
            &state,
            &TestEntity {
                id: uuid::Uuid::new_v4(),
                name: "Unrelated".into(),
                procurement: None,
            },
            "CREATE",
            "unrelated",
        )
        .await
        .expect("log unrelated");

        let found = ActivityService::find_by_procurement(&state, procurement_id)
            .await
            .expect("find_by_procurement should succeed");

        assert!(
            found.iter().any(|a| a.id == direct.id),
            "activity keyed on the procurement id should be returned"
        );
        assert!(
            found.iter().any(|a| a.id == child.id),
            "sub-entity activity linked by procurement_id should be returned"
        );
        assert!(
            !found.iter().any(|a| a.id == unrelated.id),
            "unrelated activity must not be returned"
        );

        purge(&[direct.id, child.id, unrelated.id], &state).await;
    }

    #[rocket::async_test]
    async fn test_activity_find_all_ordering_is_newest_first() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        let ent = entity("Ordering");
        let first = ActivityService::log_create(&state, &ent)
            .await
            .expect("log_create first");
        // Ensure a distinct timestamp even on a fast machine.
        tokio::time::sleep(std::time::Duration::from_millis(10)).await;
        let second = ActivityService::log_delete(&state, &ent)
            .await
            .expect("log_delete second");

        let all = ActivityService::find_all(&state, 50, 0)
            .await
            .expect("find_all");
        let idx_first = all.iter().position(|a| a.id == first.id).expect("first present");
        let idx_second = all
            .iter()
            .position(|a| a.id == second.id)
            .expect("second present");
        assert!(
            idx_second < idx_first,
            "newest activity must come before older ones"
        );

        purge(&[first.id, second.id], &state).await;
    }

    #[rocket::async_test]
    async fn test_activity_find_all_filtered_trims_and_uppercases_action() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        let ent = entity("Trim Filter");
        let created = ActivityService::log_create(&state, &ent)
            .await
            .expect("log_create");
        let deleted = ActivityService::log_delete(&state, &ent)
            .await
            .expect("log_delete");

        // Lowercase + whitespace must still match the stored uppercase action.
        let filter = ActivityFilterInput {
            action: Some("  create  ".to_string()),
            entity_type: None,
            created_after: None,
            created_before: None,
        };
        let filtered = ActivityService::find_all_filtered(&state, &filter, 50, 0)
            .await
            .expect("find_all_filtered");

        assert!(filtered.iter().any(|a| a.id == created.id));
        assert!(!filtered.iter().any(|a| a.id == deleted.id));

        // An empty/whitespace filter is treated as "no filter".
        let empty = ActivityFilterInput {
            action: Some("   ".to_string()),
            entity_type: Some("".to_string()),
            created_after: None,
            created_before: None,
        };
        let unfiltered = ActivityService::find_all_filtered(&state, &empty, 50, 0)
            .await
            .expect("find_all_filtered empty");
        assert!(
            unfiltered.iter().any(|a| a.id == deleted.id),
            "blank filter values must not exclude rows"
        );

        // created_before in the past must exclude everything.
        let past = ActivityFilterInput {
            action: None,
            entity_type: None,
            created_after: None,
            created_before: Some(chrono::Utc::now() - chrono::Duration::hours(1)),
        };
        let none = ActivityService::find_all_filtered(&state, &past, 50, 0)
            .await
            .expect("find_all_filtered past");
        assert!(
            none.is_empty(),
            "created_before an hour ago must not match recent rows"
        );

        purge(&[created.id, deleted.id], &state).await;
    }

    #[rocket::async_test]
    async fn test_activity_find_by_entity_filters_on_type_too() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        let shared_id = uuid::Uuid::new_v4();
        let mine = ActivityService::log(
            &state,
            &TestEntity {
                id: shared_id,
                name: "Mine".into(),
                procurement: None,
            },
            "CREATE",
            "mine",
        )
        .await
        .expect("log mine");

        // Same entity_id, different entity_type.
        let backend = state.db.get_database_backend();
        let other_id = uuid::Uuid::new_v4();
        state
            .db
            .execute(Statement::from_sql_and_values(
                backend,
                "INSERT INTO activities (id, entity_id, entity_type, action, description, created_at) VALUES ($1, $2, 'OtherType', 'CREATE', 'other', NOW())",
                [other_id.into(), shared_id.into()],
            ))
            .await
            .expect("insert other-type activity");

        let found = ActivityService::find_by_entity(&state, shared_id, "TestEntity")
            .await
            .expect("find_by_entity");
        assert!(found.iter().any(|a| a.id == mine.id));
        assert!(
            !found.iter().any(|a| a.id == other_id),
            "entity_type must be part of the filter"
        );

        purge(&[mine.id, other_id], &state).await;
    }

    // ── Feature: ActivityQuery resolvers ────────────────────────────────────

    #[rocket::async_test]
    async fn test_activity_queries_graphql_resolvers() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        cleanup_tables(&state).await;
        let schema = build_schema(state.clone());

        let ent = TestEntity {
            id: uuid::Uuid::new_v4(),
            name: "Resolver Entity".into(),
            procurement: None,
        };
        let created = ActivityService::log_create(&state, &ent)
            .await
            .expect("log_create");
        let deleted = ActivityService::log_delete(&state, &ent)
            .await
            .expect("log_delete");

        // activities(entityId, entityType)
        let q = format!(
            r#"{{ activities(entityId: "{}", entityType: "TestEntity") {{ id action entityType }} }}"#,
            ent.id
        );
        let res = schema.execute(&q).await;
        assert!(res.errors.is_empty(), "activities errors: {:?}", res.errors);
        let rows = res.data.into_json().unwrap();
        assert_eq!(rows["activities"].as_array().unwrap().len(), 2);

        // allActivities — must include the new rows.
        let res = schema.execute("{ allActivities(limit: 100) { id action } }").await;
        assert!(res.errors.is_empty(), "allActivities: {:?}", res.errors);
        let rows = res.data.into_json().unwrap();
        let all = rows["allActivities"].as_array().unwrap();
        assert!(all.len() >= 2);

        // allActivitiesFiltered — filter by action DELETE only.
        let res = schema
            .execute(
                r#"{ allActivitiesFiltered(filter: { action: "DELETE" }, limit: 100) { id action } }"#,
            )
            .await;
        assert!(
            res.errors.is_empty(),
            "allActivitiesFiltered: {:?}",
            res.errors
        );
        let rows = res.data.into_json().unwrap();
        let filtered = rows["allActivitiesFiltered"].as_array().unwrap();
        assert!(
            filtered.iter().all(|a| a["action"] == "DELETE"),
            "every filtered row must have action DELETE"
        );

        purge(&[created.id, deleted.id], &state).await;
    }

    #[rocket::async_test]
    async fn test_activities_by_procurement_resolver_returns_linked_rows() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        let schema = build_schema(state.clone());

        let procurement_id = uuid::Uuid::new_v4();
        let linked = ActivityService::log(
            &state,
            &TestEntity {
                id: uuid::Uuid::new_v4(),
                name: "Linked Child".into(),
                procurement: Some(procurement_id),
            },
            "CREATE",
            "linked",
        )
        .await
        .expect("log linked");

        let q = format!(
            r#"{{ activitiesByProcurement(procurementId: "{}") {{ id description procurementId }} }}"#,
            procurement_id
        );
        let res = schema.execute(&q).await;
        assert!(
            res.errors.is_empty(),
            "activitiesByProcurement errors: {:?}",
            res.errors
        );
        let rows = res.data.into_json().unwrap();
        let arr = rows["activitiesByProcurement"].as_array().unwrap();
        assert!(
            arr.iter().any(|a| a["id"] == linked.id.to_string()),
            "linked activity should be returned"
        );

        purge(&[linked.id], &state).await;
    }
}