#[cfg(test)]
mod tests {
    use crate::features::document::service::DocumentService;
    use crate::features::document::types::{CreateDocumentInput, Document};
    use crate::test_helpers::*;

    #[tokio::test]
    async fn test_document_create_and_find() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        // Create document
        let doc = DocumentService::create(
            &state,
            &state.mongo_client,
            CreateDocumentInput {
                file_id: Some("test-file-1".to_string()),
                file_name: "test_doc.pdf".to_string(),
                file_path: "/uploads/test_doc.pdf".to_string(),
                file_url: "https://cdn.test/test_doc.pdf".to_string(),
                file_size: 1024,
                file_type: "application/pdf".to_string(),
            },
        ).await.expect("Failed to create document");

        assert_eq!(doc.file_name, "test_doc.pdf");
        assert_eq!(doc.file_size, 1024);
        assert!(doc.id != uuid::Uuid::nil());
        eprintln!("Created document id={}", doc.id);

        // Find by ids
        let found = DocumentService::find_all_by_ids(&state, &[doc.id])
            .await.expect("Failed to find documents by ids");
        assert_eq!(found.len(), 1);
        assert_eq!(found[0].id, doc.id);
        assert_eq!(found[0].file_name, "test_doc.pdf");

        // Find with empty ids
        let empty = DocumentService::find_all_by_ids(&state, &[])
            .await.expect("Empty ids should return empty vec");
        assert!(empty.is_empty());

        eprintln!("PASS: test_document_create_and_find");
    }

    #[tokio::test]
    async fn test_document_multiple() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        let doc1 = DocumentService::create(
            &state, &state.mongo_client,
            CreateDocumentInput {
                file_id: None,
                file_name: "doc1.pdf".to_string(),
                file_path: "/doc1.pdf".to_string(),
                file_url: "https://cdn.test/doc1.pdf".to_string(),
                file_size: 100,
                file_type: "application/pdf".to_string(),
            },
        ).await.expect("Failed to create doc1");

        let doc2 = DocumentService::create(
            &state, &state.mongo_client,
            CreateDocumentInput {
                file_id: Some("test-file-2".to_string()),
                file_name: "doc2.png".to_string(),
                file_path: "/doc2.png".to_string(),
                file_url: "https://cdn.test/doc2.png".to_string(),
                file_size: 200,
                file_type: "image/png".to_string(),
            },
        ).await.expect("Failed to create doc2");

        let found = DocumentService::find_all_by_ids(&state, &[doc1.id, doc2.id])
            .await.expect("Failed to find multiple docs");
        assert_eq!(found.len(), 2);

        eprintln!("PASS: test_document_multiple");
    }

    #[tokio::test]
    async fn test_document_xss_sanitization() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        // file_name with XSS payload should be sanitized
        let doc = DocumentService::create(
            &state, &state.mongo_client,
            CreateDocumentInput {
                file_id: None,
                file_name: "<script>alert('xss')</script>report.pdf".to_string(),
                file_path: "/safe/path.pdf".to_string(),
                file_url: "https://cdn.test/safe.pdf".to_string(),
                file_size: 100,
                file_type: "application/pdf".to_string(),
            },
        ).await.expect("Failed to create document with XSS name");

        assert!(!doc.file_name.contains("<script>"),
            "XSS payload in file_name should be sanitized: got '{}'", doc.file_name);

        eprintln!("PASS: test_document_xss_sanitization");
    }
}
