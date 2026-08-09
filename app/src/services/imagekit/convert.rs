/// Image format conversion utilities.
///
/// All conversions target WebP format for optimal compression and quality.
use super::ImageKitClient;

impl ImageKitClient {
    /// Convert an image to WebP format.
    ///
    /// Uses default quality (auto). For compression control, use `convert_with_quality`.
    ///
    /// # Example
    /// ```ignore
    /// let url = client.convert_to_webp("/image.jpg");
    /// ```
    pub fn convert_to_webp(&self, path: &str) -> String {
        self.build_url(path, "f-webp")
    }

    /// Convert an image to WebP with specific quality.
    ///
    /// Quality range: 1-100 (lower = smaller file, lower quality).
    ///
    /// # Example
    /// ```ignore
    /// let url = client.convert_with_quality("/image.png", 60);
    /// ```
    pub fn convert_with_quality(&self, path: &str, quality: u8) -> String {
        let transform = format!("q-{},f-webp", quality.clamp(1, 100));
        self.build_url(path, &transform)
    }

    /// Convert an image to WebP with lossless compression.
    ///
    /// Best for images where quality is critical (screenshots, graphics).
    ///
    /// # Example
    /// ```ignore
    /// let url = client.convert_to_webp_lossless("/image.png");
    /// ```
    pub fn convert_to_webp_lossless(&self, path: &str) -> String {
        // ImageKit doesn't have explicit lossless WebP, but quality 100 + lo-true
        // provides near-lossless results
        self.build_url(path, "q-100,lo-true,f-webp")
    }

    /// Get multiple format variants of an image.
    ///
    /// Returns URLs for WebP (default), and original format.
    /// Useful for responsive images with fallbacks.
    ///
    /// # Example
    /// ```ignore
    /// let variants = client.get_format_variants("/image.jpg");
    /// // Returns: { "webp": "...", "original": "..." }
    /// ```
    pub fn get_format_variants(&self, path: &str) -> std::collections::HashMap<&'static str, String> {
        let mut variants = std::collections::HashMap::new();
        variants.insert("webp", self.convert_to_webp(path));
        variants.insert("original", format!("{}/{}", self.url_endpoint.trim_end_matches('/'), path.trim_start_matches('/')));
        variants
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn client() -> ImageKitClient {
        ImageKitClient {
            client: reqwest::Client::new(),
            public_key: "pub".into(),
            private_key: "priv".into(),
            url_endpoint: "https://ik.imagekit.io/abc".into(),
            upload_base_url: "https://upload.imagekit.io".into(),
        }
    }

    #[test]
    fn conversions() {
        let c = client();
        assert!(c.convert_to_webp("/img.png").contains("f-webp"));
        assert!(c.convert_with_quality("/img.png", 60).contains("q-60,f-webp"));
        assert!(c.convert_to_webp_lossless("/img.png").contains("q-100,lo-true,f-webp"));
        let v = c.get_format_variants("/img.jpg");
        assert!(v["webp"].contains("f-webp"));
        assert!(v["original"].contains("/img.jpg"));
    }
}
