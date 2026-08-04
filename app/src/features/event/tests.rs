#[cfg(test)]
mod tests {
    use crate::features::event::service::EventService;
    use crate::features::event::types::{CreateEventInput, UpdateEventInput};
    use crate::test_helpers::*;
    use chrono::Datelike;

    #[tokio::test]
    async fn test_event_crud_flow() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        let now = chrono::Utc::now();

        // CREATE
        let event = EventService::create(
            &state,
            None,
            CreateEventInput {
                id: None,
                title: "Test Event".to_string(),
                description: Some("Description".to_string()),
                event_date: now,
                project_id: None,
            },
        ).await.expect("Failed to create event");

        assert_eq!(event.title, "Test Event");
        assert!(event.id != uuid::Uuid::nil());

        // FIND BY ID
        let found = EventService::find_by_id(&state, event.id).await.expect("Failed to find event");
        assert_eq!(found.id, event.id);
        assert_eq!(found.title, "Test Event");

        // FIND ALL (this month should include our event)
        let month = now.month() as i32;
        let year = now.year();
        let all = EventService::find_all(&state, Some(month), Some(year))
            .await.expect("Failed to find all events");
        assert!(all.iter().any(|e| e.id == event.id), "Event should appear in monthly listing");

        // FIND BY IDS
        let by_ids = EventService::find_all_by_ids(&state, &[event.id])
            .await.expect("Failed to find by ids");
        assert_eq!(by_ids.len(), 1);
        assert_eq!(by_ids[0].id, event.id);

        eprintln!("PASS: test_event_crud_flow");
    }

    #[tokio::test]
    async fn test_event_not_found() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        let fake_id = uuid::Uuid::new_v4();
        let result = EventService::find_by_id(&state, fake_id).await;
        assert!(result.is_err(), "Finding non-existent event should fail");
    }

    #[tokio::test]
    async fn test_event_empty_ids() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        let result = EventService::find_all_by_ids(&state, &[]).await.expect("Empty ids should return empty vec");
        assert!(result.is_empty(), "Empty id list should return empty results");
    }

    #[tokio::test]
    async fn test_event_find_all_default() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        let result = EventService::find_all(&state, None, None).await;
        assert!(result.is_ok(), "find_all with no filters should succeed");
    }

    #[tokio::test]
    async fn test_event_update() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        let event = EventService::create(
            &state,
            None,
            CreateEventInput {
                id: None,
                title: "Before".to_string(),
                description: None,
                event_date: chrono::Utc::now(),
                project_id: None,
            },
        ).await.expect("create");

        // Partial update: only title changes; description stays None.
        let updated = EventService::update(
            &state,
            event.id,
            UpdateEventInput {
                title: Some("After".to_string()),
                description: None,
                event_date: None,
                project_id: None,
            },
        ).await.expect("update");
        assert_eq!(updated.title, "After");
        assert_eq!(updated.id, event.id);

        // Verify persisted.
        let found = EventService::find_by_id(&state, event.id).await.expect("find");
        assert_eq!(found.title, "After");
    }

    #[tokio::test]
    async fn test_event_update_not_found() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        let result = EventService::update(
            &state,
            uuid::Uuid::new_v4(),
            UpdateEventInput {
                title: Some("x".to_string()),
                description: None,
                event_date: None,
                project_id: None,
            },
        ).await;
        assert!(result.is_err(), "Updating a non-existent event should fail");
    }

    #[tokio::test]
    async fn test_event_delete() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        let event = EventService::create(
            &state,
            None,
            CreateEventInput {
                id: None,
                title: "To delete".to_string(),
                description: None,
                event_date: chrono::Utc::now(),
                project_id: None,
            },
        ).await.expect("create");

        let deleted = EventService::delete(&state, event.id).await.expect("delete");
        assert!(deleted);

        let found = EventService::find_by_id(&state, event.id).await;
        assert!(found.is_err(), "Deleted event should not be found");
    }

    #[tokio::test]
    async fn test_event_delete_not_found() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        let result = EventService::delete(&state, uuid::Uuid::new_v4()).await;
        assert!(result.is_err(), "Deleting a non-existent event should fail");
    }
}
