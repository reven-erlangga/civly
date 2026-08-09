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

    #[tokio::test]
    async fn test_upload_file_success_with_mock_imagekit() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;
        cleanup_tables(&state).await;

        // Spin up a mock ImageKit server that returns a valid upload response.
        use tokio::io::{AsyncReadExt, AsyncWriteExt};
        use tokio::net::TcpListener;
        let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
        let base = format!("http://{}", listener.local_addr().unwrap());
        let handle = tokio::spawn(async move {
            loop {
                let Ok((mut sock, _)) = listener.accept().await else { break };
                let mut buf = vec![0u8; 4096];
                let _ = sock.read(&mut buf).await;
                let body = r#"{"fileId":"fid1","name":"a.pdf","url":"https://ik/a.pdf","filePath":"/a.pdf","size":10}"#;
                let resp = format!(
                    "HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
                    body.len(), body
                );
                let _ = sock.write_all(resp.as_bytes()).await;
            }
        });

        // Point ImageKit at the mock server.
        std::env::set_var("IMAGEKIT_UPLOAD_URL", &base);
        std::env::set_var("IMAGEKIT_URL_ENDPOINT", "https://ik.imagekit.io/civly/");
        std::env::set_var("IMAGEKIT_PUBLIC_KEY", "pk");
        std::env::set_var("IMAGEKIT_PRIVATE_KEY", "sk");

        use base64::Engine;
        let b64 = base64::engine::general_purpose::STANDARD.encode(b"%PDF-1.4 hello");
        let input = crate::features::upload::types::UploadFileInput {
            file_base64: b64,
            file_name: "success.pdf".into(),
            mime_type: "application/pdf".into(),
        };
        let asset = UploadService::upload_file(&state, input).await.expect("upload_file");
        assert_eq!(asset.name, "success.pdf");
        assert_eq!(asset.url.as_deref(), Some("https://ik/a.pdf"));
        handle.abort();
        eprintln!("PASS: test_upload_file_success_with_mock_imagekit");
    }
}
