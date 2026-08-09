/// Image transformation utilities for resizing and cropping.
///
/// Provides preset sizes and custom transformation builders.
use super::ImageKitClient;

/// Preset image sizes for common use cases.
#[derive(Debug, Clone, Copy)]
pub enum ImagePreset {
    /// 64x64, cover crop (thumbnails, avatars)
    Thumbnail,
    /// 200x200, cover crop (profile pictures)
    Avatar,
    /// 400x300, cover crop (card images)
    Card,
    /// 800x600, contain fit (medium display)
    Medium,
    /// 1200px width, height auto (full-width display)
    Large,
}

impl ImagePreset {
    /// Get the ImageKit transformation string for this preset.
    pub fn to_transformation(&self) -> &'static str {
        match self {
            Self::Thumbnail => "w-64,h-64,fo-auto,c-maintain_ratio",
            Self::Avatar => "w-200,h-200,fo-auto,c-maintain_ratio",
            Self::Card => "w-400,h-300,fo-auto,c-maintain_ratio",
            Self::Medium => "w-800,h-600,fo-auto,c-maintain_ratio",
            Self::Large => "w-1200,c-at_max",
        }
    }
}

impl ImageKitClient {
    /// Transform an image to a preset size.
    ///
    /// Automatically converts to WebP format.
    ///
    /// # Example
    /// ```ignore
    /// let url = client.transform_to_preset("/image.jpg", ImagePreset::Thumbnail);
    /// ```
    pub fn transform_to_preset(&self, path: &str, preset: ImagePreset) -> String {
        let transform = format!("{},f-webp", preset.to_transformation());
        self.build_url(path, &transform)
    }

    /// Transform an image with custom dimensions.
    ///
    /// Automatically converts to WebP format.
    /// Uses smart crop (focus auto) to maintain aspect ratio.
    ///
    /// # Example
    /// ```ignore
    /// let url = client.transform("/image.jpg", 400, 300);
    /// ```
    pub fn transform(&self, path: &str, width: u32, height: u32) -> String {
        let transform = format!("w-{},h-{},fo-auto,c-maintain_ratio,f-webp", width, height);
        self.build_url(path, &transform)
    }

    /// Transform an image with width only (height auto).
    ///
    /// Automatically converts to WebP format.
    ///
    /// # Example
    /// ```ignore
    /// let url = client.transform_width("/image.jpg", 800);
    /// ```
    pub fn transform_width(&self, path: &str, width: u32) -> String {
        let transform = format!("w-{},c-at_max,f-webp", width);
        self.build_url(path, &transform)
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
    fn presets() {
        assert!(ImagePreset::Thumbnail.to_transformation().contains("w-64"));
        assert!(ImagePreset::Avatar.to_transformation().contains("w-200"));
        assert!(ImagePreset::Card.to_transformation().contains("w-400"));
        assert!(ImagePreset::Medium.to_transformation().contains("w-800"));
        assert!(ImagePreset::Large.to_transformation().contains("w-1200"));
    }

    #[test]
    fn transforms() {
        let c = client();
        let url = c.transform_to_preset("/img.jpg", ImagePreset::Thumbnail);
        assert!(url.contains("/tr:w-64,h-64,fo-auto,c-maintain_ratio,f-webp,img.jpg"), "{url}");
        assert!(c.transform("/img.jpg", 400, 300).contains("w-400,h-300,fo-auto,c-maintain_ratio,f-webp,img.jpg"));
        assert!(c.transform_width("/img.jpg", 800).contains("w-800,c-at_max,f-webp,img.jpg"));
    }
}
