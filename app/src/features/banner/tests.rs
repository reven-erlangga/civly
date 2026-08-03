#[cfg(test)]
mod tests {
    use crate::features::banner::service::BannerService;
    use crate::AppState;
    use sea_orm::{ConnectionTrait, Statement};

    async fn get_test_state() -> AppState {
        let db_url = std::env::var("DATABASE_URL")
            .unwrap_or_else(|_| "postgres://admin:admin@127.0.0.1:5432/civly".to_string());

        let db = sea_orm::Database::connect(&db_url)
            .await
            .expect("Failed to connect to test DB");

        let redis_client = redis::Client::open(
            std::env::var("REDIS_URL").unwrap_or_else(|_| "redis://127.0.0.1:6379".to_string()),
        )
        .expect("Failed to create redis client");
        let cache = crate::services::redis::CacheClient::from_env();
        let mongo_client = mongodb::Client::with_uri_str(
            std::env::var("MONGO_URI").unwrap_or_else(|_| "mongodb://admin:admin@127.0.0.1:27017".to_string()),
        )
        .await
        .expect("Failed to create mongo client for tests");
        let db_pool = sqlx::postgres::PgPoolOptions::new()
            .max_connections(2)
            .connect(&db_url)
            .await
            .expect("Failed to connect PgPool for test migrations");
        // Ensure schema exists (tables created by migrations).
        crate::run_migrations(&db_pool).await;

        AppState {
            redis_client,
            cache,
            db,
            db_pool,
            mongo_client,
        }
    }

    #[tokio::test]
    async fn test_banner_lifecycle() {
        let state = get_test_state().await;

        // 1. Create banner with meta
        let banner = BannerService::create(
            &state,
            "Test Title Markdown".into(),
            "**markdown content**".into(),
            Some(true),
            Some(serde_json::json!({"showOnce": true})),
            None,
            None,
        )
        .await
        .expect("Failed to create banner");

        assert_eq!(banner.title, "Test Title Markdown");
        assert!(banner.is_active);
        assert_eq!(banner.meta, serde_json::json!({"showOnce": true}));

        // 2. Find by id
        let found = BannerService::find_by_id(&state, banner.id)
            .await
            .expect("Failed to find banner");
        assert_eq!(found.id, banner.id);

        // 3. Search and filter
        let all = BannerService::find_all(&state, Some(true), Some("Markdown".into()))
            .await
            .expect("Failed to find all");
        assert!(all.iter().any(|b| b.id == banner.id));

        // 4. Toggle active
        let updated = BannerService::toggle_active(&state, banner.id, false)
            .await
            .expect("Failed to toggle");
        assert!(!updated.is_active);

        // 5. Soft delete
        assert!(BannerService::delete(&state, banner.id)
            .await
            .expect("Failed to delete"));
        assert!(BannerService::find_by_id(&state, banner.id).await.is_err());
    }

    #[tokio::test]
    async fn test_banner_meta_crud() {
        let state = get_test_state().await;

        // Create with meta
        let b = BannerService::create(
            &state,
            "Meta Test".into(),
            "content".into(),
            Some(true),
            Some(serde_json::json!({"priority": "high", "dismissible": true})),
            None,
            None,
        )
        .await
        .expect("create");

        assert_eq!(b.meta["priority"], "high");
        assert_eq!(b.meta["dismissible"], true);

        // Update meta
        let updated = BannerService::update(
            &state,
            b.id,
            None,
            None,
            None,
            Some(serde_json::json!({"priority": "low"})),
            None,
            None,
        )
        .await
        .expect("update");

        assert_eq!(updated.meta["priority"], "low");
        assert!(updated.meta.get("dismissible").is_none());

        // Cleanup
        BannerService::delete(&state, b.id).await.ok();
    }

    #[tokio::test]
    async fn test_banner_show_once() {
        let state = get_test_state().await;
        let fp_a = "DEVICE-FP-A";
        let fp_b = "DEVICE-FP-B";

        let b = BannerService::create(
            &state,
            "ShowOnce Banner".into(),
            "content".into(),
            Some(true),
            Some(serde_json::json!({"showOnce": true})),
            None,
            None,
        )
        .await
        .expect("create");

        // Both devices should see it initially
        let for_a = BannerService::find_active_for_client(&state, fp_a)
            .await
            .expect("query");
        assert!(for_a.iter().any(|x| x.id == b.id), "FP-A should see banner");

        let for_b = BannerService::find_active_for_client(&state, fp_b)
            .await
            .expect("query");
        assert!(for_b.iter().any(|x| x.id == b.id), "FP-B should see banner");

        // Record view for FP-A
        let viewed = BannerService::record_view(&state, b.id, fp_a)
            .await
            .expect("record");
        assert!(viewed, "First view should be recorded");

        // Duplicate record_view should be idempotent
        let viewed2 = BannerService::record_view(&state, b.id, fp_a)
            .await
            .expect("record dup");
        assert!(!viewed2, "Duplicate view should return false");

        // FP-A should NOT see it anymore, FP-B still should
        let for_a2 = BannerService::find_active_for_client(&state, fp_a)
            .await
            .expect("query");
        assert!(
            !for_a2.iter().any(|x| x.id == b.id),
            "FP-A should NOT see banner after view"
        );

        let for_b2 = BannerService::find_active_for_client(&state, fp_b)
            .await
            .expect("query");
        assert!(
            for_b2.iter().any(|x| x.id == b.id),
            "FP-B should still see banner"
        );

        // Cleanup
        let backend = state.db.get_database_backend();
        state.db.execute(Statement::from_sql_and_values(
            backend,
            "DELETE FROM banner_views WHERE banner_id = $1",
            [b.id.into()],
        ))
        .await
        .ok();
        BannerService::delete(&state, b.id).await.ok();
    }

    #[tokio::test]
    async fn test_banner_schedule_filter() {
        let state = get_test_state().await;
        let now = chrono::Utc::now();

        // Past banner (ended yesterday)
        let past = BannerService::create(
            &state,
            "Past".into(),
            "c".into(),
            Some(true),
            None,
            Some(now - chrono::Duration::days(2)),
            Some(now - chrono::Duration::days(1)),
        )
        .await
        .expect("create past");

        // Active banner (started yesterday, ends tomorrow)
        let active = BannerService::create(
            &state,
            "Active".into(),
            "c".into(),
            Some(true),
            None,
            Some(now - chrono::Duration::days(1)),
            Some(now + chrono::Duration::days(1)),
        )
        .await
        .expect("create active");

        // Future banner (starts tomorrow)
        let future = BannerService::create(
            &state,
            "Future".into(),
            "c".into(),
            Some(true),
            None,
            Some(now + chrono::Duration::days(1)),
            Some(now + chrono::Duration::days(2)),
        )
        .await
        .expect("create future");

        // find_active_for_client should only return the active one
        let visible = BannerService::find_active_for_client(&state, "SCHEDULE-TEST-FP")
            .await
            .expect("query");
        let visible_ids: Vec<_> = visible.iter().map(|b| b.id).collect();

        assert!(
            visible_ids.contains(&active.id),
            "Active banner should be visible"
        );
        assert!(
            !visible_ids.contains(&past.id),
            "Past banner should NOT be visible"
        );
        assert!(
            !visible_ids.contains(&future.id),
            "Future banner should NOT be visible"
        );

        // Cleanup
        for id in [past.id, active.id, future.id] {
            BannerService::delete(&state, id).await.ok();
        }
    }
}
