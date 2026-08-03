#[cfg(test)]
mod tests {
    use crate::features::activation::service::ActivationService;
    use crate::features::activation::CreateLicenseKeyInput;
    use crate::features::auth::service::{refresh_license_token, token_activate_license};
    use crate::features::auth::token;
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

        let _ = db
            .execute(Statement::from_string(
                db.get_database_backend(),
                "ALTER TABLE contacts DROP CONSTRAINT IF EXISTS contacts_type_check".to_owned(),
            ))
            .await;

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
    async fn test_token_license_flow() {
        let state = get_test_state().await;

        // 1. Create a license key first
        let lk = ActivationService::create_license_key(
            &state,
            CreateLicenseKeyInput {
                pc_name: "TOKEN-PC".to_string(),
                licensee_name: "Token User".to_string(),
                notes: Some("Token test key".to_string()),
                expires_at: Some(chrono::Utc::now() + chrono::Duration::days(30)),
            },
        )
        .await
        .expect("Failed to generate license key");

        // 2. Activate via token_activate_license (JWT flow)
        let token_result = token_activate_license(
            &state,
            lk.code.clone(),
            "FINGERPRINT-TOKEN".to_string(),
            "1.0.0".to_string(),
            Some("10.0.0.1".to_string()),
        )
        .await
        .expect("Failed token_activate_license");

        assert_eq!(token_result.status, "active");
        assert!(token_result.access_token.is_some());
        assert!(token_result.refresh_token.is_some());
        assert_eq!(token_result.expires_in, Some(86400));
        assert!(token_result.error_code.is_none());

        let access_token = token_result.access_token.unwrap();
        let refresh_token_str = token_result.refresh_token.unwrap();

        // 3. Verify the JWT access token
        let claims = token::verify_access_token(&access_token);
        assert!(claims.is_some(), "JWT should be valid");
        let claims = claims.unwrap();
        assert_eq!(claims.sub, lk.id);

        // 4. Refresh the token
        let refresh_result = refresh_license_token(&state, refresh_token_str.clone())
            .await
            .expect("Failed refresh_license_token");

        assert_eq!(refresh_result.status, "success");
        assert!(refresh_result.access_token.is_some());
        assert!(refresh_result.refresh_token.is_some());
        // New refresh token should be different (token rotation)
        assert_ne!(
            refresh_result.refresh_token.as_deref(),
            Some(refresh_token_str.as_str())
        );

        // 5. Old refresh token should be consumed (cannot be reused)
        let reuse_result = refresh_license_token(&state, refresh_token_str)
            .await
            .expect("Reuse check");
        assert_eq!(reuse_result.status, "invalid_token");
        assert_eq!(
            reuse_result.error_code,
            Some("invalid_or_expired_refresh_token".to_string())
        );

        // 6. Token activation with invalid code
        let bad_result = token_activate_license(
            &state,
            "INVALID-CODE-X".to_string(),
            "FINGERPRINT-X".to_string(),
            "1.0.0".to_string(),
            None,
        )
        .await
        .expect("Invalid code check");
        assert_eq!(bad_result.status, "failed");
        assert_eq!(bad_result.error_code, Some("invalid_license_key".to_string()));
        assert!(bad_result.access_token.is_none());
    }

    #[tokio::test]
    async fn test_token_guard_edge_cases() {
        let state = get_test_state().await;

        // 1. Token activation with revoked key
        let lk = ActivationService::create_license_key(
            &state,
            CreateLicenseKeyInput {
                pc_name: "REVOKE-PC".to_string(),
                licensee_name: "Revoke User".to_string(),
                notes: None,
                expires_at: Some(chrono::Utc::now() + chrono::Duration::days(30)),
            },
        )
        .await
        .expect("Failed to generate key");

        // Revoke first
        ActivationService::revoke_license_key(&state, lk.id)
            .await
            .expect("Failed to revoke");

        let result = token_activate_license(
            &state,
            lk.code.clone(),
            "FINGERPRINT-REV".to_string(),
            "1.0.0".to_string(),
            None,
        )
        .await
        .expect("Revoked check");

        assert_eq!(result.status, "failed");
        assert_eq!(result.error_code, Some("key_revoked".to_string()));
        assert!(result.access_token.is_none());

        // 2. Token activation with expired key
        let lk2 = ActivationService::create_license_key(
            &state,
            CreateLicenseKeyInput {
                pc_name: "EXP-PC".to_string(),
                licensee_name: "Exp User".to_string(),
                notes: None,
                expires_at: Some(chrono::Utc::now() - chrono::Duration::days(1)), // already expired
            },
        )
        .await
        .expect("Failed to generate expired key");

        let result2 = token_activate_license(
            &state,
            lk2.code.clone(),
            "FINGERPRINT-EXP".to_string(),
            "1.0.0".to_string(),
            None,
        )
        .await
        .expect("Expired check");

        assert_eq!(result2.status, "failed");
        assert_eq!(result2.error_code, Some("key_expired".to_string()));
        assert!(result2.access_token.is_none());

        // 3. Refresh token with non-existent token
        let bad_refresh = refresh_license_token(
            &state,
            "this-refresh-token-does-not-exist".to_string(),
        )
        .await
        .expect("Bad refresh check");

        assert_eq!(bad_refresh.status, "invalid_token");
        assert_eq!(
            bad_refresh.error_code,
            Some("invalid_or_expired_refresh_token".to_string())
        );
    }

    #[tokio::test]
    async fn test_jwt_token_generation_and_verification() {
        // Test JWT token utilities directly
        let license_id = uuid::Uuid::new_v4();
        let fingerprint = "test-fingerprint-123";

        let token_str = token::generate_access_token(license_id, fingerprint);
        assert!(!token_str.is_empty());

        let claims = token::verify_access_token(&token_str);
        assert!(claims.is_some());
        let claims = claims.unwrap();
        assert_eq!(claims.sub, license_id);
        assert_eq!(claims.fp, fingerprint);
        assert!(claims.exp > claims.iat);

        // Tampered token should fail
        let tampered = format!("{}x", &token_str[..token_str.len() - 1]);
        assert!(token::verify_access_token(&tampered).is_none());

        // Completely invalid token
        assert!(token::verify_access_token("not-a-jwt-token").is_none());
    }

    #[tokio::test]
    async fn test_refresh_token_hash_utils() {
        // Test that SHA-256 hashing works for refresh tokens
        let (raw, hash) = token::generate_refresh_token();
        assert_eq!(raw.len(), 32); // 32 hex chars (each iteration produces 1 hex char)
        assert_eq!(hash.len(), 64); // SHA-256 hex = 64 chars

        // Same input -> same hash
        let hash2 = token::hex_hash(&raw);
        assert_eq!(hash, hash2);

        // Different input -> different hash
        let (raw3, hash3) = token::generate_refresh_token();
        assert_ne!(hash, hash3);
        assert_ne!(raw, raw3);
    }
}

