#[cfg(test)]
mod tests {
    use crate::features::activation::service::ActivationService;
    use crate::features::activation::CreateLicenseKeyInput;
    use crate::features::sticky_note::model::StickyNote;
    use crate::AppState;
    use sea_orm::{Statement, TryGetable};

    async fn get_test_state() -> AppState {
        let db_url = std::env::var("DATABASE_URL")
            .unwrap_or_else(|_| "postgres://postgres:postgres@db:5432/civly_db".to_string());

        let db = sea_orm::Database::connect(&db_url)
            .await
            .expect("Failed to connect to test DB");

        AppState {
            db,
            db_pool: todo!("tests need db_pool"),
            redis_client: todo!("tests need redis"),
            cache: todo!("tests need cache"),
            mongo_client: todo!("tests need mongo"),
        }
    }

    #[tokio::test]
    async fn test_sticky_note_lifecycle() {
        let state = get_test_state().await;
        let db = &state.db;

        // 1. Create a dummy license key first to bind notes to
        let lk = ActivationService::create_license_key(
            &state,
            CreateLicenseKeyInput {
                pc_name: "PC-TEST-NOTE".to_string(),
                licensee_name: "Test Licensee".to_string(),
                notes: Some("Notes testing".to_string()),
                expires_at: Some(chrono::Utc::now() + chrono::Duration::days(1)),
            },
        )
        .await
        .expect("Failed to generate license key for notes test");

        // 2. Insert sticky note (direct SQL, no CreateStickyNoteInput since license_key_id comes from token)
        let note_id = uuid::Uuid::new_v4();
        let backend = db.get_database_backend();
        let stmt = Statement::from_sql_and_values(
            backend,
            "INSERT INTO sticky_notes (id, license_key_id, title, content, color) \
             VALUES ($1, $2, $3, $4, $5) \
             RETURNING id, license_key_id, title, content, color, created_at, updated_at",
            [
                note_id.into(),
                lk.id.into(),
                "Test Title".into(),
                "Test Content".into(),
                Some("#ffffff".to_string()).into(),
            ],
        );
        let row = db
            .query_one(stmt)
            .await
            .expect("Failed to insert sticky note")
            .expect("No row returned");
        let note = StickyNote {
            id: row.try_get_by_index(0).unwrap(),
            license_key_id: row.try_get_by_index(1).unwrap(),
            title: row.try_get_by_index(2).unwrap(),
            content: row.try_get_by_index(3).unwrap(),
            color: row.try_get_by_index(4).unwrap(),
            created_at: row.try_get_by_index(5).unwrap(),
            updated_at: row.try_get_by_index(6).unwrap(),
        };

        assert_eq!(note.title, "Test Title");
        assert_eq!(note.content, "Test Content");
        assert_eq!(note.color.as_deref(), Some("#ffffff"));
        assert_eq!(note.license_key_id, lk.id);

        // 3. Update sticky note
        let stmt = Statement::from_sql_and_values(
            backend,
            "UPDATE sticky_notes \
             SET title = $1, content = $2, color = $3, updated_at = NOW() \
             WHERE id = $4 \
             RETURNING id, license_key_id, title, content, color, created_at, updated_at",
            [
                "Updated Title".into(),
                "Updated Content".into(),
                Some("#000000".to_string()).into(),
                note.id.into(),
            ],
        );
        let row = db
            .query_one(stmt)
            .await
            .expect("Failed to update sticky note")
            .expect("No row returned");
        let updated = StickyNote {
            id: row.try_get_by_index(0).unwrap(),
            license_key_id: row.try_get_by_index(1).unwrap(),
            title: row.try_get_by_index(2).unwrap(),
            content: row.try_get_by_index(3).unwrap(),
            color: row.try_get_by_index(4).unwrap(),
            created_at: row.try_get_by_index(5).unwrap(),
            updated_at: row.try_get_by_index(6).unwrap(),
        };

        assert_eq!(updated.title, "Updated Title");
        assert_eq!(updated.content, "Updated Content");
        assert_eq!(updated.color.as_deref(), Some("#000000"));

        // 4. Fetch/list notes
        let stmt = Statement::from_sql_and_values(
            backend,
            "SELECT id, license_key_id, title, content, color, created_at, updated_at \
             FROM sticky_notes \
             WHERE license_key_id = $1",
            [lk.id.into()],
        );
        let rows = db.query_all(stmt).await.expect("Failed to fetch list");
        let list: Vec<StickyNote> = rows
            .into_iter()
            .map(|row| StickyNote {
                id: row.try_get_by_index(0).unwrap(),
                license_key_id: row.try_get_by_index(1).unwrap(),
                title: row.try_get_by_index(2).unwrap(),
                content: row.try_get_by_index(3).unwrap(),
                color: row.try_get_by_index(4).unwrap(),
                created_at: row.try_get_by_index(5).unwrap(),
                updated_at: row.try_get_by_index(6).unwrap(),
            })
            .collect();

        assert_eq!(list.len(), 1);
        assert_eq!(list[0].title, "Updated Title");

        // 5. Delete note
        let res = db
            .execute(Statement::from_sql_and_values(
                backend,
                "DELETE FROM sticky_notes WHERE id = $1",
                [note.id.into()],
            ))
            .await
            .expect("Failed to delete sticky note");

        assert_eq!(res.rows_affected(), 1);
    }
}
