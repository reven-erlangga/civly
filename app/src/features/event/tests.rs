#[cfg(test)]
mod tests {
    use crate::features::event::service::EventService;
    use crate::features::event::types::{CreateEventInput, Event};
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
}
