//! Tests for the ImageKit client REST operations using a local mock server.

use crate::services::imagekit::ImageKitClient;
use tokio::io::{AsyncReadExt, AsyncWriteExt};
use tokio::net::TcpListener;

/// Spin up a tiny HTTP server that always returns the given body/status,
/// then return its base URL and a handle to stop it.
async fn mock_server(status: &'static str, body: String) -> (String, tokio::task::JoinHandle<()>) {
    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let addr = listener.local_addr().unwrap();
    let base = format!("http://{}", addr);
    let handle = tokio::spawn(async move {
        loop {
            let Ok((mut sock, _)) = listener.accept().await else { break };
            let mut buf = vec![0u8; 4096];
            let _ = sock.read(&mut buf).await;
            let response = format!(
                "HTTP/1.1 {}\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{}",
                status,
                body.len(),
                body
            );
            let _ = sock.write_all(response.as_bytes()).await;
        }
    });
    (base, handle)
}

fn client(base: &str) -> ImageKitClient {
    ImageKitClient {
        client: reqwest::Client::new(),
        public_key: "pk".into(),
        private_key: "sk".into(),
        url_endpoint: "https://ik.imagekit.io/civly/".into(),
        upload_base_url: base.into(),
    }
}

#[tokio::test]
async fn test_imagekit_upload_success() {
    let (base, _h) = mock_server(
        "200 OK",
        r#"{"fileId":"fid1","name":"a.pdf","url":"https://ik/a.pdf","filePath":"/a.pdf","size":10}"#
            .to_string(),
    )
    .await;
    let c = client(&base);
    let resp = c.upload(b"%PDF", "a.pdf", Some("assets")).await.expect("upload");
    assert_eq!(resp.file_id, "fid1");
    assert_eq!(resp.name, "a.pdf");
    assert_eq!(resp.url, "https://ik/a.pdf");
    assert_eq!(resp.file_path, "/a.pdf");
    eprintln!("PASS: test_imagekit_upload_success");
}

#[tokio::test]
async fn test_imagekit_upload_api_error() {
    let (base, _h) = mock_server("500 Internal Server Error", "oops".to_string()).await;
    let c = client(&base);
    let err = c.upload(b"x", "a.pdf", None).await.unwrap_err();
    match err {
        crate::services::imagekit::ImageKitError::Api { status, .. } => assert_eq!(status, 500),
        other => panic!("expected Api error, got {:?}", other),
    }
    eprintln!("PASS: test_imagekit_upload_api_error");
}

#[tokio::test]
async fn test_imagekit_download_success() {
    let (base, _h) = mock_server("200 OK", "HELLOBYTES".to_string()).await;
    let c = client(&base);
    let bytes = c.download(&format!("{}/file", base)).await.expect("download");
    assert_eq!(bytes, b"HELLOBYTES");
    eprintln!("PASS: test_imagekit_download_success");
}

#[tokio::test]
async fn test_imagekit_delete_success_and_404() {
    // 404 should be treated as success (already gone).
    let (base, _h) = mock_server("404 Not Found", "".to_string()).await;
    let c = client(&base);
    c.delete("fid1").await.expect("delete 404 ok");
    eprintln!("PASS: test_imagekit_delete_success_and_404");
}
