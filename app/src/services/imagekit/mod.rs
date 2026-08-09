pub mod compress;
pub mod convert;
pub mod transform;

#[cfg(test)]
pub mod tests;

use reqwest::Client;

/// ImageKit service configuration and client.
///
/// Provides URL-based image transformations (compress, resize, convert)
/// and REST API operations (upload, delete).
pub struct ImageKitClient {
    pub client: Client,
    pub public_key: String,
    pub private_key: String,
    pub url_endpoint: String,
    /// API base for upload/delete (defaults to upload.imagekit.io; overridable
    /// in tests via IMAGEKIT_UPLOAD_URL to point at a local mock server).
    pub upload_base_url: String,
}

impl ImageKitClient {
    /// Create a new ImageKit client from environment variables.
    ///
    /// Required env vars:
    /// - `IMAGEKIT_PUBLIC_KEY`
    /// - `IMAGEKIT_PRIVATE_KEY`
    /// - `IMAGEKIT_URL_ENDPOINT`
    pub fn from_env() -> Self {
        Self {
            client: Client::new(),
            public_key: std::env::var("IMAGEKIT_PUBLIC_KEY").unwrap_or_default(),
            private_key: std::env::var("IMAGEKIT_PRIVATE_KEY").unwrap_or_default(),
            url_endpoint: std::env::var("IMAGEKIT_URL_ENDPOINT").unwrap_or_default(),
            upload_base_url: std::env::var("IMAGEKIT_UPLOAD_URL")
                .unwrap_or_else(|_| "https://upload.imagekit.io".to_string()),
        }
    }

    /// Build a transformation URL from a source path and transformation string.
    ///
    /// # Example
    /// ```ignore
    /// let url = client.build_url("/image.jpg", "w-400,h-300,q-80,f-webp");
    /// // Returns: https://ik.imagekit.io/xxx/tr:w-400,h-300,q-80,f-webp/image.jpg
    /// ```
    pub fn build_url(&self, path: &str, transformation: &str) -> String {
        let endpoint = self.url_endpoint.trim_end_matches('/');
        format!("{}/tr:{},{}", endpoint, transformation, path.trim_start_matches('/'))
    }

    /// Upload a file to ImageKit via REST API.
    ///
    /// Returns the file ID and URL on success.
    pub async fn upload(
        &self,
        file: &[u8],
        file_name: &str,
        folder: Option<&str>,
    ) -> Result<ImageKitUploadResponse, ImageKitError> {
        use base64::Engine;

        let file_b64 = base64::engine::general_purpose::STANDARD.encode(file);

        let mut form = vec![
            ("file", file_b64),
            ("fileName", file_name.to_string()),
            ("publicKey", self.public_key.clone()),
        ];

        if let Some(f) = folder {
            form.push(("folder", f.to_string()));
        }

        let resp = self
            .client
            .post(format!("{}/api/v1/files/upload", self.upload_base_url))
            .basic_auth(&self.private_key, Some(""))
            .form(&form)
            .send()
            .await
            .map_err(|e| ImageKitError::Network(e.to_string()))?;

        if !resp.status().is_success() {
            let status = resp.status();
            let body = resp.text().await.unwrap_or_default();
            return Err(ImageKitError::Api {
                status: status.as_u16(),
                message: body,
            });
        }

        resp.json::<ImageKitUploadResponse>()
            .await
            .map_err(|e| ImageKitError::Parse(e.to_string()))
    }

    /// Download a file from ImageKit by its URL as raw bytes.
    pub async fn download(&self, url: &str) -> Result<Vec<u8>, ImageKitError> {
        let resp = self
            .client
            .get(url)
            .send()
            .await
            .map_err(|e| ImageKitError::Network(e.to_string()))?;

        if !resp.status().is_success() {
            let status = resp.status();
            let body = resp.text().await.unwrap_or_default();
            return Err(ImageKitError::Api {
                status: status.as_u16(),
                message: body,
            });
        }

        resp.bytes()
            .await
            .map(|b| b.to_vec())
            .map_err(|e| ImageKitError::Parse(e.to_string()))
    }

    /// Delete a file from ImageKit by file ID.
    pub async fn delete(&self, file_id: &str) -> Result<(), ImageKitError> {
        let url = format!("{}/api/v1/files/{}", self.upload_base_url, file_id);

        let resp = self
            .client
            .delete(&url)
            .basic_auth(&self.private_key, Some(""))
            .send()
            .await
            .map_err(|e| ImageKitError::Network(e.to_string()))?;

        if !resp.status().is_success() && resp.status().as_u16() != 404 {
            let status = resp.status();
            let body = resp.text().await.unwrap_or_default();
            return Err(ImageKitError::Api {
                status: status.as_u16(),
                message: body,
            });
        }

        Ok(())
    }
}

/// Response from ImageKit upload API.
#[derive(serde::Deserialize, Debug)]
pub struct ImageKitUploadResponse {
    #[serde(rename = "fileId")]
    pub file_id: String,
    pub name: String,
    pub url: String,
    #[serde(rename = "filePath")]
    pub file_path: String,
    pub size: Option<u64>,
}

/// ImageKit service errors.
#[derive(Debug)]
pub enum ImageKitError {
    Network(String),
    Api { status: u16, message: String },
    Parse(String),
}

impl std::fmt::Display for ImageKitError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::Network(e) => write!(f, "Network error: {}", e),
            Self::Api { status, message } => {
                write!(f, "API error ({}): {}", status, message)
            }
            Self::Parse(e) => write!(f, "Parse error: {}", e),
        }
    }
}
