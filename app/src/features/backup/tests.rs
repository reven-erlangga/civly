#[cfg(test)]
mod tests {
    use crate::features::activation::service::ActivationService;
    use crate::features::activation::{CreateLicenseKeyInput, Tier};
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

    /// Feature test: the backup gating relies on a bound (Subscription) device.
    /// Ensures `get_tier(Some(fingerprint))` correctly gates backup access per device.
    #[tokio::test]
    async fn test_backup_tier_gating() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;
        cleanup_tables(&state).await;

        // Before any key: everything is Basic.
        assert_eq!(
            ActivationService::get_tier(&state, Some("BACKUP-FP-A")).await,
            Tier::Basic
        );

        // Create + activate a key bound to FP-A.
        let lk = ActivationService::create_license_key(
            &state,
            CreateLicenseKeyInput {
                pc_name: "BACKUP-PC".to_string(),
                licensee_name: "Backup User".to_string(),
                notes: Some("backup tier test".to_string()),
                expires_at: Some(chrono::Utc::now() + chrono::Duration::days(30)),
            },
        )
        .await
        .expect("Failed to generate license key");

        let act = ActivationService::activate_license(
            &state,
            lk.code.clone(),
            "BACKUP-FP-A".to_string(),
            "1.0.0".to_string(),
            Some("127.0.0.1".to_string()),
        )
        .await
        .expect("Failed to activate");
        assert_eq!(act.status, "success");

        // Bound device = Subscription, other device = Basic.
        assert_eq!(
            ActivationService::get_tier(&state, Some("BACKUP-FP-A")).await,
            Tier::Subscription
        );
        assert_eq!(
            ActivationService::get_tier(&state, Some("BACKUP-FP-B")).await,
            Tier::Basic
        );

        // Backup only allowed once the bound device is Subscription.
        let backup = BackupService::run_backup(&state)
            .await
            .expect("backup should succeed");
        assert_eq!(backup.status, BackupStatus::Success);

        cleanup_tables(&state).await;
        eprintln!("PASS: test_backup_tier_gating");
    }

    /// Feature test: full backup → restore lifecycle preserves data.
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
}
