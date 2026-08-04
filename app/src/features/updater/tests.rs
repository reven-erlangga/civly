#[cfg(test)]
mod tests {
    use crate::features::updater::service::UpdaterService;
    use crate::features::updater::types::CreateReleaseInput;
    use crate::test_helpers::*;

    #[test]
    fn test_compare_versions() {
        use std::cmp::Ordering;
        assert_eq!(UpdaterService::compare_versions("1.0.0", "1.0.0"), Ordering::Equal);
        assert_eq!(UpdaterService::compare_versions("1.0.1", "1.0.0"), Ordering::Greater);
        assert_eq!(UpdaterService::compare_versions("0.9.9", "1.0.0"), Ordering::Less);
        assert_eq!(UpdaterService::compare_versions("1.10.0", "1.9.0"), Ordering::Greater);
        // Trailing zero differences are equal.
        assert_eq!(UpdaterService::compare_versions("1.0", "1.0.0"), Ordering::Equal);
        eprintln!("PASS: test_compare_versions");
    }

    #[tokio::test]
    async fn test_release_crud_and_latest() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;
        cleanup_tables(&state).await;

        // Create two releases for the same platform, different versions.
        let _old = UpdaterService::create_release(
            &state,
            CreateReleaseInput {
                version: "1.0.0".to_string(),
                notes: Some("initial".to_string()),
                platform: "darwin-aarch64".to_string(),
                url: "https://github.com/u/r/releases/download/v1.0.0/app.dmg".to_string(),
                signature: "sig-old".to_string(),
                is_active: Some(true),
            },
        )
        .await
        .expect("create old release");
        let new = UpdaterService::create_release(
            &state,
            CreateReleaseInput {
                version: "1.1.0".to_string(),
                notes: Some("bugfix".to_string()),
                platform: "darwin-aarch64".to_string(),
                url: "https://github.com/u/r/releases/download/v1.1.0/app.dmg".to_string(),
                signature: "sig-new".to_string(),
                is_active: Some(true),
            },
        )
        .await
        .expect("create new release");

        // List all releases.
        let all = UpdaterService::find_all(&state).await.expect("list releases");
        assert!(all.len() >= 2, "should list at least the created releases");

        // Client on 1.0.0 should get 1.1.0.
        let latest = UpdaterService::latest_for_platform(&state, "darwin-aarch64", "1.0.0")
            .await
            .expect("latest query");
        assert!(latest.is_some());
        assert_eq!(latest.as_ref().unwrap().version, "1.1.0");

        // Client on 1.1.0 should get nothing (up to date).
        let up_to_date = UpdaterService::latest_for_platform(&state, "darwin-aarch64", "1.1.0")
            .await
            .expect("latest query");
        assert!(up_to_date.is_none());

        // Update payload shape for the target.
        let payload = UpdaterService::build_update_payload(&latest.unwrap(), "darwin-aarch64");
        assert_eq!(payload.version, "1.1.0");
        assert!(payload.platforms.contains_key("darwin-aarch64"));
        assert_eq!(payload.platforms["darwin-aarch64"].signature, "sig-new");

        // Delete the new release.
        let deleted = UpdaterService::delete_release(&state, new.id)
            .await
            .expect("delete release");
        assert!(deleted);

        // After deleting the new release, a 1.0.0 client is up to date (nothing newer).
        let latest_again = UpdaterService::latest_for_platform(&state, "darwin-aarch64", "1.0.0")
            .await
            .expect("latest query");
        assert!(
            latest_again.is_none(),
            "no newer release than 1.0.0 remains, so no update"
        );

        // Deleting a missing id returns false.
        assert!(!UpdaterService::delete_release(&state, uuid::Uuid::new_v4())
            .await
            .unwrap_or(true));

        cleanup_tables(&state).await;
        eprintln!("PASS: test_release_crud_and_latest");
    }
}
