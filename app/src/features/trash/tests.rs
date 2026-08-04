#[cfg(test)]
mod tests {
    use crate::features::trash::service::TrashService;
    use crate::test_helpers::*;
    use crate::AppState;
    use sea_orm::*;

    /// Insert a soft-deleted procurement row directly (no admin/client setup needed).
    async fn insert_deleted_procurement(state: &AppState, name: &str) -> uuid::Uuid {
        let id = uuid::Uuid::new_v4();
        let backend = state.db.get_database_backend();
        state
            .db
            .execute(sea_orm::Statement::from_sql_and_values(
                backend,
                "INSERT INTO procurements (id, code, name, budget, materials, upcoming_event_ids, administration_document_ids, milestones, settings, status, priority, deleted_at, created_at, updated_at) VALUES ($1, $2, $3, 0, '{}', '[]', '[]', '[]', '{}', 'draft', 'medium', NOW(), NOW(), NOW())",
                [id.into(), format!("TR-{}", uuid::Uuid::new_v4()).into(), name.into()],
            ))
            .await
            .expect("insert deleted procurement");
        id
    }

    async fn admin_state() -> Option<AppState> {
        let state = get_test_state().await?;
        run_test_migrations(&state).await;
        Some(state)
    }

    #[tokio::test]
    async fn test_trash_list_and_restore_procurement() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        let id = insert_deleted_procurement(&state, "Trash Me").await;

        let items = TrashService::list(&state).await.expect("list trash");
        assert!(
            items.iter().any(|i| i.r#type == "procurement" && i.name == "Trash Me"),
            "soft-deleted procurement should be in trash"
        );

        let trash_id = format!("procurement:{}", id);
        let restored = TrashService::restore(&state, &trash_id)
            .await
            .expect("restore");
        assert_eq!(restored.original_id, id);

        // After restore it should no longer be in trash.
        let items = TrashService::list(&state).await.expect("list trash");
        assert!(
            !items.iter().any(|i| i.original_id == id && i.r#type == "procurement"),
            "restored procurement should leave trash"
        );
    }

    #[tokio::test]
    async fn test_trash_permanent_delete() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        let id = insert_deleted_procurement(&state, "Permanent").await;
        let trash_id = format!("procurement:{}", id);

        assert!(TrashService::permanent_delete(&state, &trash_id)
            .await
            .expect("permanent delete"));

        // Restore of a permanently-deleted item should fail (not found).
        assert!(TrashService::restore(&state, &trash_id).await.is_err());
    }

    #[tokio::test]
    async fn test_trash_invalid_id() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        assert!(TrashService::restore(&state, "garbage").await.is_err());
        assert!(TrashService::restore(&state, "unknown:not-a-uuid").await.is_err());
        assert!(TrashService::permanent_delete(&state, "garbage").await.is_err());
    }
}
