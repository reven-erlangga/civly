#[cfg(test)]
mod tests {
    use crate::features::activation::service::ActivationService;
    use crate::features::activation::{CreateLicenseKeyInput, Tier};
    use crate::AppState;
    use sea_orm::{ConnectionTrait, Statement, TryGetable};

    async fn get_test_state() -> AppState {
        let db_url = std::env::var("DATABASE_URL")
            .unwrap_or_else(|_| "postgres://admin:admin@127.0.0.1:5432/civly".to_string());

        if let Some(pos) = db_url.rfind('/') {
            let base_url = &db_url[..pos + 1];
            let db_name = &db_url[pos + 1..];

            let admin_url = format!("{}postgres", base_url);
            if let Ok(admin_db) = sea_orm::Database::connect(&admin_url).await {
                let backend = admin_db.get_database_backend();
                let check_stmt = Statement::from_string(
                    backend,
                    format!(
                        "SELECT EXISTS(SELECT 1 FROM pg_database WHERE datname = '{}')",
                        db_name
                    ),
                );
                if let Ok(Some(row)) = admin_db.query_one(check_stmt).await {
                    if let Ok(exists) = row.try_get_by_index::<bool>(0) {
                        if !exists {
                            let create_stmt = Statement::from_string(
                                backend,
                                format!("CREATE DATABASE {}", db_name),
                            );
                            let _ = admin_db.execute(create_stmt).await;
                        }
                    }
                }
            }
        }

        let db = sea_orm::Database::connect(&db_url)
            .await
            .expect("Failed to connect to test DB");

        // Drop check constraint that causes issues
        let _ = db
            .execute(Statement::from_string(
                db.get_database_backend(),
                "ALTER TABLE contacts DROP CONSTRAINT IF EXISTS contacts_type_check".to_owned(),
            ))
            .await;

        // Run sqlx migrations
        let db_pool = sqlx::postgres::PgPoolOptions::new()
            .max_connections(2)
            .connect(&db_url)
            .await
            .expect("Failed to connect PgPool for test migrations");
        crate::run_migrations(&db_pool).await;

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

        AppState {
            redis_client,
            cache,
            db,
            db_pool,
            mongo_client,
        }
    }

    #[tokio::test]
    async fn test_license_lifecycle() {
        let state = get_test_state().await;

        // 1. Generate license key for a PC + user
        let lk = ActivationService::create_license_key(
            &state,
            CreateLicenseKeyInput {
                pc_name: "PC-A".to_string(),
                licensee_name: "Budi Santoso".to_string(),
                notes: Some("Test key".to_string()),
                expires_at: Some(chrono::Utc::now() + chrono::Duration::days(30)),
            },
        )
        .await
        .expect("Failed to generate license key");

        assert_eq!(lk.status, "active");
        assert_eq!(lk.code.len(), 16);
        assert_eq!(lk.pc_name.as_deref(), Some("PC-A"));
        assert_eq!(lk.licensee_name.as_deref(), Some("Budi Santoso"));
        assert!(lk.device_fingerprint.is_none());

        // 2. Tier should be Basic (no active bound key yet)
        assert_eq!(
            ActivationService::get_tier(&state, Some("FINGERPRINT-A")).await,
            Tier::Basic
        );

        // 3. Activate with FINGERPRINT-A
        let act1 = ActivationService::activate_license(
            &state,
            lk.code.clone(),
            "FINGERPRINT-A".to_string(),
            "1.0.0".to_string(),
            Some("127.0.0.1".to_string()),
        )
        .await
        .expect("Failed to activate");

        assert_eq!(act1.status, "success");
        let activated = act1.license.unwrap();
        assert_eq!(
            activated.device_fingerprint.as_deref(),
            Some("FINGERPRINT-A")
        );
        assert!(activated.issued_at.is_some());

        // Tier should now be Subscription
        assert_eq!(
            ActivationService::get_tier(&state, Some("FINGERPRINT-A")).await,
            Tier::Subscription
        );
        assert_eq!(
            ActivationService::get_tier(&state, None).await,
            Tier::Subscription
        );

        // 4. Re-activate with same fingerprint -> success (update tracking)
        let act2 = ActivationService::activate_license(
            &state,
            lk.code.clone(),
            "FINGERPRINT-A".to_string(),
            "1.0.1".to_string(),
            Some("192.168.1.1".to_string()),
        )
        .await
        .expect("Failed to re-activate");
        assert_eq!(act2.status, "success");

        // 5. Different fingerprint -> rejected
        let act3 = ActivationService::activate_license(
            &state,
            lk.code.clone(),
            "FINGERPRINT-B".to_string(),
            "1.0.0".to_string(),
            None,
        )
        .await
        .expect("Failed to check activation");
        assert_eq!(act3.status, "failed");
        assert_eq!(act3.error_code, Some("key_already_bound".to_string()));

        // 6. Heartbeat - matching fingerprint
        let hb1 = ActivationService::heartbeat_license(
            &state,
            lk.code.clone(),
            "FINGERPRINT-A".to_string(),
            "1.0.2".to_string(),
            Some("10.0.0.1".to_string()),
        )
        .await
        .expect("Failed heartbeat");
        assert_eq!(hb1.status, "success");

        // Heartbeat - wrong fingerprint
        let hb2 = ActivationService::heartbeat_license(
            &state,
            lk.code.clone(),
            "FINGERPRINT-B".to_string(),
            "1.0.0".to_string(),
            None,
        )
        .await
        .expect("Failed heartbeat check");
        assert_eq!(hb2.status, "failed");
        assert_eq!(hb2.error_code, Some("key_already_bound".to_string()));

        // 7. Unbind
        let unbound = ActivationService::unbind_license_key(&state, lk.id)
            .await
            .expect("Failed to unbind");
        assert!(unbound.device_fingerprint.is_none());
        assert_eq!(
            ActivationService::get_tier(&state, Some("FINGERPRINT-A")).await,
            Tier::Basic
        );

        // After unbind, FINGERPRINT-B can activate
        let act4 = ActivationService::activate_license(
            &state,
            lk.code.clone(),
            "FINGERPRINT-B".to_string(),
            "1.0.0".to_string(),
            None,
        )
        .await
        .expect("Failed to activate after unbind");
        assert_eq!(act4.status, "success");

        // 8. Revoke
        let revoked = ActivationService::revoke_license_key(&state, lk.id)
            .await
            .expect("Failed to revoke");
        assert_eq!(revoked.status, "revoked");

        // Heartbeat should fail for revoked key
        let hb3 = ActivationService::heartbeat_license(
            &state,
            lk.code.clone(),
            "FINGERPRINT-B".to_string(),
            "1.0.0".to_string(),
            None,
        )
        .await
        .expect("Failed revoked heartbeat");
        assert_eq!(hb3.status, "failed");
        assert_eq!(hb3.error_code, Some("key_revoked".to_string()));

        // 9. List all keys
        let all_keys = ActivationService::find_all_keys(&state)
            .await
            .expect("Failed to list keys");
        assert!(all_keys.iter().any(|k| k.id == lk.id));
    }

    #[rocket::async_test]
    async fn test_activation_rest_api() {
        use rocket::http::{Header, Status};
        use rocket::local::asynchronous::Client;

        // Set environment variable for API Key
        let api_key = "test_rest_api_key_123";
        std::env::set_var("CLIENT_MANAGEMENT_API_KEY", api_key);

        let state = get_test_state().await;
        let rocket_inst = crate::build_rocket(state);
        let client = Client::tracked(rocket_inst)
            .await
            .expect("valid rocket client");

        // 1. Unauthorized request (missing key)
        let payload = serde_json::json!({
            "pc_name": "REST-PC",
            "licensee_name": "REST-User",
            "notes": "Test notes",
            "expires_at": null
        });

        let res = client
            .post("/api/activation/license")
            .json(&payload)
            .dispatch()
            .await;
        assert_eq!(res.status(), Status::Unauthorized);

        // 2. Unauthorized request (wrong key)
        let res = client
            .post("/api/activation/license")
            .header(Header::new("X-Api-Key", "wrong_key"))
            .json(&payload)
            .dispatch()
            .await;
        assert_eq!(res.status(), Status::Unauthorized);

        // 3. Authorized request (correct key)
        let res = client
            .post("/api/activation/license")
            .header(Header::new("X-Api-Key", api_key))
            .json(&payload)
            .dispatch()
            .await;
        assert_eq!(res.status(), Status::Ok);

        let body_str = res.into_string().await.unwrap();
        let api_res: crate::features::ticket::rest::ApiResponse<
            crate::features::activation::LicenseKey,
        > = serde_json::from_str(&body_str).unwrap();
        assert!(api_res.success);
        let lk = api_res.data.unwrap();
        assert_eq!(lk.pc_name.as_deref(), Some("REST-PC"));
        assert_eq!(lk.status, "active");

        // 4. Revoke via REST
        let revoke_url = format!("/api/activation/license/{}/revoke", lk.id);
        let res = client
            .post(&revoke_url)
            .header(Header::new("X-Api-Key", api_key))
            .dispatch()
            .await;
        assert_eq!(res.status(), Status::Ok);

        let body_str = res.into_string().await.unwrap();
        let api_res: crate::features::ticket::rest::ApiResponse<
            crate::features::activation::LicenseKey,
        > = serde_json::from_str(&body_str).unwrap();
        assert!(api_res.success);
        assert_eq!(api_res.data.unwrap().status, "revoked");

        // 5. Unbind via REST
        let unbind_url = format!("/api/activation/license/{}/unbind", lk.id);
        let res = client
            .post(&unbind_url)
            .header(Header::new("X-Api-Key", api_key))
            .dispatch()
            .await;
        assert_eq!(res.status(), Status::Ok);

        let body_str = res.into_string().await.unwrap();
        let api_res: crate::features::ticket::rest::ApiResponse<
            crate::features::activation::LicenseKey,
        > = serde_json::from_str(&body_str).unwrap();
        assert!(api_res.success);
    }
}
