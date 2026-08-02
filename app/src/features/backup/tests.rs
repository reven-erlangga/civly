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
}
