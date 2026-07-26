/// Image compression utilities.
///
/// Provides quality-based compression with automatic WebP conversion.
use super::ImageKitClient;

/// Compression quality levels.
#[derive(Debug, Clone, Copy)]
pub enum CompressionQuality {
    /// Maximum compression, quality 20 (smallest file size)
    Maximum,
    /// High compression, quality 40
    High,
    /// Balanced compression, quality 60
    Medium,
    /// Low compression, quality 80
    Low,
    /// Custom quality (1-100)
    Custom(u8),
}

impl CompressionQuality {
    /// Get the quality value (1-100).
    pub fn value(&self) -> u8 {
        match self {
            Self::Maximum => 20,
            Self::High => 40,
            Self::Medium => 60,
            Self::Low => 80,
            Self::Custom(q) => (*q).clamp(1, 100),
        }
    }
}

impl ImageKitClient {
    /// Compress an image with specified quality.
    ///
    /// Automatically converts to WebP format for optimal compression.
    ///
    /// # Example
    /// ```ignore
    /// let url = client.compress("/image.jpg", CompressionQuality::Maximum);
    /// ```
    pub fn compress(&self, path: &str, quality: CompressionQuality) -> String {
        let transform = format!("q-{},f-webp", quality.value());
        self.build_url(path, &transform)
    }

    /// Compress and transform an image in one operation.
    ///
    /// Combines compression with resizing for optimal file size.
    ///
    /// # Example
    /// ```ignore
    /// let url = client.compress_and_transform("/image.jpg", CompressionQuality::High, 800, 600);
    /// ```
    pub fn compress_and_transform(
        &self,
        path: &str,
        quality: CompressionQuality,
        width: u32,
        height: u32,
    ) -> String {
        let transform = format!(
            "w-{},h-{},q-{},fo-auto,c-maintain_ratio,f-webp",
            width,
            height,
            quality.value()
        );
        self.build_url(path, &transform)
    }

    /// Maximum compression with auto-optimized size.
    ///
    /// Uses quality 20 and smart cropping for smallest possible file.
    ///
    /// # Example
    /// ```ignore
    /// let url = client.compress_maximum("/image.jpg");
    /// ```
    pub fn compress_maximum(&self, path: &str) -> String {
        let transform = "q-20,fo-auto,c-maintain_ratio,f-webp";
        self.build_url(path, transform)
    }
}
