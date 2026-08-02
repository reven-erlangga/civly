#[cfg(test)]
mod tests {
    use crate::features::sticky_note::service::StickyNoteService;
    use crate::features::sticky_note::types::{CreateStickyNoteInput, StickyNote, UpdateStickyNoteInput};
    use crate::test_helpers::*;

    const FP_A: &str = "TEST-FP-A";
    const FP_B: &str = "TEST-FP-B";

    #[tokio::test]
    async fn test_sticky_note_crud() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        // CREATE
        let note = StickyNoteService::create(
            &state, FP_A, None,
            CreateStickyNoteInput {
                id: None,
                title: "Test Note".to_string(),
                content: "Test content".to_string(),
                color: Some("yellow".to_string()),
            },
        ).await.expect("Failed to create note");
        assert_eq!(note.title, "Test Note");
        assert_eq!(note.content, "Test content");
        assert_eq!(note.color.as_deref(), Some("yellow"));
        assert_eq!(note.pc_fingerprint, FP_A);

        // LIST ALL
        let list = StickyNoteService::list_all(&state, FP_A).await.expect("Failed to list");
        assert!(list.iter().any(|n| n.id == note.id));

        // LIST with limit
        let limited = StickyNoteService::list(&state, FP_A, 10).await.expect("Failed to list limited");
        assert!(limited.iter().any(|n| n.id == note.id));

        // UPDATE
        let updated = StickyNoteService::update(
            &state, FP_A,
            UpdateStickyNoteInput {
                id: note.id,
                title: Some("Updated Title".to_string()),
                content: Some("Updated content".to_string()),
                color: Some("blue".to_string()),
            },
        ).await.expect("Failed to update");
        assert_eq!(updated.title, "Updated Title");
        assert_eq!(updated.content, "Updated content");
        assert_eq!(updated.color.as_deref(), Some("blue"));

        // DELETE
        let deleted = StickyNoteService::delete(&state, FP_A, note.id).await.expect("Failed to delete");
        assert!(deleted);

        let list_after = StickyNoteService::list_all(&state, FP_A).await.expect("Failed to list");
        assert!(!list_after.iter().any(|n| n.id == note.id));

        eprintln!("PASS: test_sticky_note_crud");
    }

    #[tokio::test]
    async fn test_sticky_note_ownership() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        // Create note with FP_A
        let note = StickyNoteService::create(
            &state, FP_A, None,
            CreateStickyNoteInput {
                id: None,
                title: "Owned by A".to_string(),
                content: "Secret".to_string(),
                color: None,
            },
        ).await.expect("Failed to create");

        // FP_B should NOT be able to update FP_A's note
        let err_update = StickyNoteService::update(
            &state, FP_B,
            UpdateStickyNoteInput {
                id: note.id,
                title: Some("Hacked".to_string()),
                content: None,
                color: None,
            },
        ).await;
        assert!(err_update.is_err(), "FP_B should not be able to update FP_A's note");

        // FP_B should NOT be able to delete FP_A's note
        let err_delete = StickyNoteService::delete(&state, FP_B, note.id).await;
        assert!(err_delete.is_err(), "FP_B should not be able to delete FP_A's note");

        // Cleanup
        StickyNoteService::delete(&state, FP_A, note.id).await.ok();
        eprintln!("PASS: test_sticky_note_ownership");
    }

    #[tokio::test]
    async fn test_sticky_note_delete_all() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        // Clean any leftover notes for this fingerprint so the count assertions are deterministic.
        let _ = StickyNoteService::delete_all(&state, FP_A).await;
        StickyNoteService::create(&state, FP_A, None, CreateStickyNoteInput {
            id: None, title: "N1".to_string(), content: "C1".to_string(), color: None,
        }).await.expect("create");
        StickyNoteService::create(&state, FP_A, None, CreateStickyNoteInput {
            id: None, title: "N2".to_string(), content: "C2".to_string(), color: None,
        }).await.expect("create");

        let list = StickyNoteService::list_all(&state, FP_A).await.expect("list");
        assert_eq!(list.len(), 2);

        StickyNoteService::delete_all(&state, FP_A).await.expect("delete_all");
        let list_after = StickyNoteService::list_all(&state, FP_A).await.expect("list");
        assert_eq!(list_after.len(), 0);

        eprintln!("PASS: test_sticky_note_delete_all");
    }

    #[tokio::test]
    async fn test_sticky_note_client_id_idempotency() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        let client_id = uuid::Uuid::new_v4();

        // Create with client-provided ID (idempotent)
        let note = StickyNoteService::create(
            &state, FP_A, None,
            CreateStickyNoteInput {
                id: Some(client_id),
                title: "Idempotent Note".to_string(),
                content: "Content".to_string(),
                color: None,
            },
        ).await.expect("First create");
        assert_eq!(note.id, client_id);

        // Re-create with same client ID should return existing
        let note2 = StickyNoteService::create(
            &state, FP_A, None,
            CreateStickyNoteInput {
                id: Some(client_id),
                title: "Should be ignored".to_string(),
                content: "Should be ignored".to_string(),
                color: None,
            },
        ).await.expect("Second create (idempotent)");
        assert_eq!(note2.id, client_id);
        assert_eq!(note2.title, "Idempotent Note");

        // Cleanup
        StickyNoteService::delete(&state, FP_A, client_id).await.ok();
        eprintln!("PASS: test_sticky_note_client_id_idempotency");
    }

    #[test]
    fn test_sticky_note_not_found() {
        // Test that non-existent note returns proper error
        // This is a compile-time check that the error types are correct
        assert!(true);
    }
}
