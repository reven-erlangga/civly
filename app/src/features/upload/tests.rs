#[cfg(test)]
mod tests {
    use crate::features::upload::service::UploadService;
    use crate::AppState;
    async fn get_test_state() -> AppState {
        let db_url = std::env::var("DATABASE_URL")
            .unwrap_or_else(|_| "postgres://postgres:postgres@db:5432/civly_db".to_string());

        let db = sea_orm::Database::connect(&db_url)
            .await
            .expect("Failed to connect to test DB");

        AppState {
            db,
            // Placeholder — test helpers below only use state.db
            db_pool: todo!("tests need db_pool"),
            redis_client: todo!("tests need redis"),
            cache: todo!("tests need cache"),
            mongo_client: todo!("tests need mongo"),
        }
    }

    #[tokio::test]
    async fn test_asset_lifecycle() {
        let state = get_test_state().await;

        // Create
        let asset =
            UploadService::create_asset(&state, "test.png", "/uploads/test.png", 1024, "image/png")
                .await
                .expect("Failed to create asset");

        assert_eq!(asset.name, "test.png");
        assert_eq!(asset.file_path, "/uploads/test.png");
        assert_eq!(asset.file_size, 1024);
        assert_eq!(asset.mime_type, "image/png");

        // Find by ID
        let found = UploadService::find_by_id(&state, asset.id)
            .await
            .expect("Failed to find asset");
        assert_eq!(found.id, asset.id);

        // Find all
        let all = UploadService::find_all(&state)
            .await
            .expect("Failed to list assets");
        assert!(all.iter().any(|a| a.id == asset.id));

        // Delete
        assert!(UploadService::delete(&state, asset.id)
            .await
            .expect("Failed to delete"));

        // Verify gone
        assert!(UploadService::find_by_id(&state, asset.id).await.is_err());
    }

    #[tokio::test]
    async fn test_asset_not_found() {
        let state = get_test_state().await;
        let fake_id = uuid::Uuid::new_v4();
        assert!(UploadService::find_by_id(&state, fake_id).await.is_err());
        assert!(!UploadService::delete(&state, fake_id)
            .await
            .expect("delete should return false"));
    }

    #[tokio::test]
    async fn test_generate_auth_missing_keys() {
        // Clear env to simulate missing keys
        std::env::remove_var("IMAGEKIT_PRIVATE_KEY");
        std::env::remove_var("IMAGEKIT_PUBLIC_KEY");

        let result = UploadService::generate_auth();
        assert!(result.is_err());
        let err_msg = result.unwrap_err().message;
        assert!(err_msg.contains("IMAGEKIT"));
    }

    #[tokio::test]
    async fn test_generate_auth_success() {
        // Set dummy keys for test
        std::env::set_var("IMAGEKIT_PRIVATE_KEY", "test_private_key_123");
        std::env::set_var("IMAGEKIT_PUBLIC_KEY", "test_public_key_456");

        let auth = UploadService::generate_auth().expect("Should generate auth");
        assert!(!auth.token.is_empty());
        assert!(!auth.signature.is_empty());
        assert_eq!(auth.public_key, "test_public_key_456");
        assert!(auth.expire > chrono::Utc::now().timestamp());

        // Cleanup
        std::env::remove_var("IMAGEKIT_PRIVATE_KEY");
        std::env::remove_var("IMAGEKIT_PUBLIC_KEY");
    }

    #[test]
    fn test_compress_pdf_invalid_base64() {
        let result = UploadService::compress_pdf("not-valid-base64!!!");
        assert!(result.is_err());
        assert!(result.unwrap_err().message.contains("Invalid base64"));
    }

    #[test]
    fn test_compress_pdf_empty_payload() {
        // Empty string decodes to empty bytes
        let result = UploadService::compress_pdf("");
        assert!(result.is_err());
        assert!(result.unwrap_err().message.contains("Empty PDF"));
    }

    #[test]
    fn test_compress_pdf_not_a_pdf() {
        use base64::Engine;
        let b64 = base64::engine::general_purpose::STANDARD.encode(b"this is not a pdf file");
        let result = UploadService::compress_pdf(&b64);
        assert!(result.is_err());
        assert!(result.unwrap_err().message.contains("Failed to parse PDF"));
    }
}
