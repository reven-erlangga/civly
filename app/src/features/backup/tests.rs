#[cfg(test)]
mod tests {
    use crate::features::backup::service::BackupService;
    use crate::features::backup::types::BackupStatus;
    use crate::test_helpers::*;

    #[tokio::test]
    async fn test_backup_create_and_list() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        // Run backup
        let backup = BackupService::run_backup(&state).await.expect("backup should succeed");
        assert_eq!(backup.status, BackupStatus::Success);
        assert!(backup.file_size > 0);
        assert!(!backup.file_path.is_empty());
        eprintln!("Backup created: id={} size={}", backup.id, backup.file_size);

        // List backups
        let backups = BackupService::find_all(&state).await.expect("list backups");
        assert!(backups.iter().any(|b| b.id == backup.id), "backup should be in list");

        eprintln!("PASS: test_backup_create_and_list");
    }

    #[tokio::test]
    async fn test_backup_status_enum() {
        // Test enum conversions
        assert_eq!(BackupStatus::Success.as_str(), "success");
        assert_eq!(BackupStatus::Failed.as_str(), "failed");
        assert_eq!(BackupStatus::Restored.as_str(), "restored");

        assert!(BackupStatus::from_str("success").is_ok());
        assert!(BackupStatus::from_str("failed").is_ok());
        assert!(BackupStatus::from_str("restored").is_ok());
        assert!(BackupStatus::from_str("invalid").is_err());

        assert_eq!(BackupStatus::Success, BackupStatus::Success);
        assert_ne!(BackupStatus::Success, BackupStatus::Failed);
        eprintln!("PASS: test_backup_status_enum");
    }

    /// Feature test: backup & restore are NOT tier-gated.
    /// Online sync is the only subscription benefit; backup works for every tier.
    #[tokio::test]
    async fn test_backup_restore_lifecycle() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;
        cleanup_tables(&state).await;

        // Seed a company row so the dump has content to restore.
        use sea_orm::*;
        let backend = state.db.get_database_backend();
        state
            .db
            .execute(Statement::from_sql_and_values(
                backend,
                "INSERT INTO companies (id, name, code, created_at, updated_at) VALUES ($1, $2, $3, NOW(), NOW())",
                vec![
                    uuid::Uuid::new_v4().into(),
                    "Restore Test Co".into(),
                    "RESTORE01".into(),
                ],
            ))
            .await
            .expect("Failed to seed company");

        // 1. Backup
        let backup = BackupService::run_backup(&state)
            .await
            .expect("backup should succeed");
        assert_eq!(backup.status, BackupStatus::Success);

        // 2. Restore
        let restored = BackupService::run_restore(&state, backup.id)
            .await
            .expect("restore should succeed");
        assert!(restored, "restore should return true");

        // 3. Backup status should now be "restored"
        let backups = BackupService::find_all(&state).await.expect("list backups");
        let restored_backup = backups
            .iter()
            .find(|b| b.id == backup.id)
            .expect("backup should exist");
        assert_eq!(restored_backup.status, BackupStatus::Restored);
        assert!(restored_backup.restored_at.is_some());

        cleanup_tables(&state).await;
        eprintln!("PASS: test_backup_restore_lifecycle");
    }

    /// Feature test: restore of a missing backup id should error.
    #[tokio::test]
    async fn test_backup_restore_not_found() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        let missing = uuid::Uuid::new_v4();
        let err = BackupService::run_restore(&state, missing).await;
        assert!(err.is_err(), "restore of missing backup should fail");
        eprintln!("PASS: test_backup_restore_not_found");
    }

    /// Backup without ImageKit configured stays local-only and reports no remote URL.
    #[tokio::test]
    async fn test_backup_local_only_when_no_imagekit() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;
        cleanup_tables(&state).await;

        // Ensure ImageKit keys are empty so the upload path is skipped.
        std::env::remove_var("IMAGEKIT_PUBLIC_KEY");
        std::env::remove_var("IMAGEKIT_PRIVATE_KEY");
        std::env::remove_var("IMAGEKIT_URL_ENDPOINT");

        let backup = BackupService::run_backup(&state)
            .await
            .expect("backup should succeed even without ImageKit");
        assert_eq!(backup.status, BackupStatus::Success);
        assert!(
            backup.remote_url.is_none(),
            "remote_url should be None when ImageKit not configured"
        );

        // Listed backup must round-trip remote_url as None.
        let backups = BackupService::find_all(&state).await.expect("list backups");
        let listed = backups
            .iter()
            .find(|b| b.id == backup.id)
            .expect("backup should be in list");
        assert!(listed.remote_url.is_none());

        cleanup_tables(&state).await;
        eprintln!("PASS: test_backup_local_only_when_no_imagekit");
    }

    /// Deleting a backup removes the DB record; deleting a missing id errors.
    #[tokio::test]
    async fn test_backup_delete() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;
        cleanup_tables(&state).await;

        // Delete of a missing id should error.
        let missing = uuid::Uuid::new_v4();
        assert!(
            BackupService::delete_backup(&state, missing).await.is_err(),
            "deleting a missing backup should fail"
        );

        // Create a backup (local-only, no ImageKit) then delete it.
        std::env::remove_var("IMAGEKIT_PUBLIC_KEY");
        std::env::remove_var("IMAGEKIT_PRIVATE_KEY");
        let backup = BackupService::run_backup(&state)
            .await
            .expect("backup should succeed");
        assert!(
            BackupService::delete_backup(&state, backup.id)
                .await
                .expect("delete should succeed")
        );

        // Confirm the record is gone.
        let backups = BackupService::find_all(&state).await.expect("list backups");
        assert!(
            !backups.iter().any(|b| b.id == backup.id),
            "backup should be removed after delete"
        );

        cleanup_tables(&state).await;
        eprintln!("PASS: test_backup_delete");
    }

    #[tokio::test]
    async fn test_backup_restore_file_missing_on_disk() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;
        cleanup_tables(&state).await;

        // Insert a backup row whose file path does not exist and has no remote URL.
        use sea_orm::*;
        let backend = state.db.get_database_backend();
        state
            .db
            .execute(Statement::from_sql_and_values(
                backend,
                "INSERT INTO backups (id, filename, file_path, file_size, status, created_at) VALUES ($1, $2, $3, $4, $5::backup_status, NOW())",
                vec![
                    uuid::Uuid::new_v4().into(),
                    "missing.json".into(),
                    "/nonexistent/path.json".into(),
                    0i64.into(),
                    BackupStatus::Success.as_str().into(),
                ],
            ))
            .await
            .expect("insert backup");

        let all = BackupService::find_all(&state).await.expect("find_all");
        let b = all.first().expect("backup exists");
        let err = BackupService::run_restore(&state, b.id).await;
        assert!(err.is_err(), "restore with missing file + no remote should fail");

        cleanup_tables(&state).await;
        eprintln!("PASS: test_backup_restore_file_missing_on_disk");
    }

    #[tokio::test]
    async fn test_backup_restore_from_remote_url() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;
        cleanup_tables(&state).await;

        // Build a valid DbDump JSON payload.
        let dump = serde_json::json!({
            "contacts": [], "identifiers": [], "companies": [], "officers": [],
            "assets": [], "events": [], "documents": [], "activities": [],
            "procurements": [], "banners": [], "banner_views": []
        });

        // Spin up a mock server serving the dump as the remote backup file.
        use tokio::io::{AsyncReadExt, AsyncWriteExt};
        use tokio::net::TcpListener;
        let body = dump.to_string();
        let body_clone = body.clone();
        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let remote_url = format!("http://{}/backup.json", listener.local_addr().unwrap());
        let handle = tokio::spawn(async move {
            let Ok((mut sock, _)) = listener.accept().await else { return };
            let mut buf = vec![0u8; 4096];
            let _ = sock.read(&mut buf).await;
            let resp = format!(
                "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
                body_clone.len(), body_clone
            );
            let _ = sock.write_all(resp.as_bytes()).await;
        });

        // Seed a backup row with no local file but a remote_url.
        use sea_orm::*;
        let backend = state.db.get_database_backend();
        state.db.execute(Statement::from_sql_and_values(
            backend,
            "INSERT INTO backups (id, filename, file_path, file_size, status, meta, remote_url, created_at) VALUES ($1,$2,$3,$4,$5::backup_status,$6,$7,NOW())",
            vec![
                uuid::Uuid::new_v4().into(),
                "remote.json".into(),
                "/nonexistent/remote.json".into(),
                0i64.into(),
                BackupStatus::Success.as_str().into(),
                serde_json::json!({"fileId": "fid"}).into(),
                remote_url.clone().into(),
            ],
        )).await.expect("insert");

        let all = BackupService::find_all(&state).await.expect("find_all");
        let b = all.first().expect("backup");
        let ok = BackupService::run_restore(&state, b.id).await.expect("restore from remote");
        assert!(ok);
        handle.abort();
        cleanup_tables(&state).await;
        eprintln!("PASS: test_backup_restore_from_remote_url");
    }

    #[tokio::test]
    async fn test_background_worker_runs_repeatedly_on_interval() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;
        cleanup_tables(&state).await;

        let count_before = count_backups(&state).await;

        // The 12h default is unusable in tests — inject a short interval and
        // expect several automatic backup runs. Poll with a generous deadline:
        // under a parallel test run each backup may take a while.
        BackupService::start_background_worker_with_interval(
            state.clone(),
            rocket::tokio::time::Duration::from_millis(20),
        );
        let deadline = tokio::time::Instant::now() + tokio::time::Duration::from_secs(10);
        let mut count_after = count_before;
        while tokio::time::Instant::now() < deadline {
            tokio::time::sleep(rocket::tokio::time::Duration::from_millis(100)).await;
            count_after = count_backups(&state).await;
            if count_after >= count_before + 2 {
                break;
            }
        }

        assert!(
            count_after >= count_before + 2,
            "worker should run repeatedly: before={} after={}",
            count_before,
            count_after
        );
        cleanup_tables(&state).await;
        eprintln!("PASS: test_background_worker_runs_repeatedly_on_interval");
    }

    async fn count_backups(state: &crate::AppState) -> i64 {
        use sea_orm::*;
        let backend = state.db.get_database_backend();
        let stmt = Statement::from_string(backend, "SELECT COUNT(*) AS n FROM backups");
        let row = state
            .db
            .query_one(stmt)
            .await
            .expect("count query")
            .expect("count row");
        row.try_get_by_index::<i64>(0).expect("count value")
    }
}
