#[cfg(test)]
mod tests {
    use crate::features::upload::service::UploadService;
    use crate::test_helpers::*;

    #[tokio::test]
    async fn test_asset_crud() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        // CREATE ASSET
        let asset = UploadService::create_asset(
            &state, "test.pdf", "/uploads/test.pdf", 1024, "application/pdf",
        ).await.expect("Failed to create asset");

        assert_eq!(asset.name, "test.pdf");
        assert_eq!(asset.file_size, 1024);
        assert_eq!(asset.mime_type, "application/pdf");
        assert!(asset.id != uuid::Uuid::nil());

        // FIND BY ID
        let found = UploadService::find_by_id(&state, asset.id).await.expect("find_by_id");
        assert_eq!(found.id, asset.id);
        assert_eq!(found.name, "test.pdf");

        // FIND ALL
        let all = UploadService::find_all(&state).await.expect("find_all");
        assert!(all.iter().any(|a| a.id == asset.id));

        // DELETE
        let deleted = UploadService::delete(&state, asset.id).await.expect("delete");
        assert!(deleted);

        let after_delete = UploadService::find_by_id(&state, asset.id).await;
        assert!(after_delete.is_err(), "Deleted asset should not be found");

        eprintln!("PASS: test_asset_crud");
    }

    #[tokio::test]
    async fn test_asset_not_found() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        let fake_id = uuid::Uuid::new_v4();
        let result = UploadService::find_by_id(&state, fake_id).await;
        assert!(result.is_err(), "Non-existent asset should not be found");
    }

    #[tokio::test]
    async fn test_compress_pdf_noop() {
        // compress_pdf should work with a valid base64 PDF
        // Test with empty/invalid base64 should error
        let result = UploadService::compress_pdf("invalid-base64!!!");
        assert!(result.is_err(), "Invalid base64 should error");
    }

    #[tokio::test]
    async fn test_generate_auth() {
        let auth = UploadService::generate_auth().expect("generate auth");
        // Returns empty strings for now
        assert!(auth.token.is_empty());
        assert!(auth.signature.is_empty());
    }

    #[tokio::test]
    async fn test_asset_multiple_create() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        let a1 = UploadService::create_asset(&state, "a.pdf", "/a", 100, "application/pdf").await.expect("create");
        let a2 = UploadService::create_asset(&state, "b.png", "/b", 200, "image/png").await.expect("create");

        let all = UploadService::find_all(&state).await.expect("find_all");
        assert!(all.iter().any(|a| a.id == a1.id), "a1 should be in list");
        assert!(all.iter().any(|a| a.id == a2.id), "a2 should be in list");

        // Cleanup
        UploadService::delete(&state, a1.id).await.ok();
        UploadService::delete(&state, a2.id).await.ok();

        eprintln!("PASS: test_asset_multiple_create");
    }

    #[tokio::test]
    async fn test_asset_empty_list() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        // Should return empty list or list with items - either is fine
        // find_all must succeed; the call above already asserts that.
        let _all = UploadService::find_all(&state).await.expect("find_all");
    }

    #[tokio::test]
    async fn test_upload_file_invalid_base64() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;
        let input = crate::features::upload::types::UploadFileInput {
            file_base64: "not-base64!!!".into(),
            file_name: "test.pdf".into(),
            mime_type: "application/pdf".into(),
        };
        let result = UploadService::upload_file(&state, input).await;
        assert!(result.is_err(), "invalid base64 should error");
    }

    #[tokio::test]
    async fn test_upload_file_disallowed_type() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;
        use base64::Engine;
        let b64 = base64::engine::general_purpose::STANDARD.encode(b"MZ\x00\x00");
        let input = crate::features::upload::types::UploadFileInput {
            file_base64: b64,
            file_name: "evil.exe".into(),
            mime_type: "application/octet-stream".into(),
        };
        let result = UploadService::upload_file(&state, input).await;
        assert!(result.is_err(), "disallowed file type should error");
    }
}
