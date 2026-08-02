/// Magic bytes signatures for allowed file types.
/// Each entry is (description, extension, min_bytes_required, signature_bytes)
const ALLOWED_TYPES: &[FileTypeEntry] = &[
    FileTypeEntry {
        _name: "PDF",
        extensions: &["pdf"],
        _mime_types: &["application/pdf"],
        signature: &[0x25, 0x50, 0x44, 0x46], // %PDF
        signature_len: 4,
    },
    FileTypeEntry {
        _name: "PNG",
        extensions: &["png"],
        _mime_types: &["image/png"],
        signature: &[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A], // PNG header
        signature_len: 8,
    },
    FileTypeEntry {
        _name: "JPEG",
        extensions: &["jpg", "jpeg"],
        _mime_types: &["image/jpeg"],
        signature: &[0xFF, 0xD8, 0xFF], // JPEG SOI marker
        signature_len: 3,
    },
    FileTypeEntry {
        _name: "ZIP (DOCX/XLSX)",
        extensions: &["docx", "xlsx"],
        _mime_types: &[
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        ],
        signature: &[0x50, 0x4B, 0x03, 0x04], // ZIP local file header
        signature_len: 4,
    },
];

struct FileTypeEntry {
    _name: &'static str,
    extensions: &'static [&'static str],
    _mime_types: &'static [&'static str],
    signature: &'static [u8],
    signature_len: usize,
}

/// Validation result returned by `validate_upload`.
#[derive(Debug)]
pub struct ValidationResult {
    pub allowed: bool,
    pub reason: Option<String>,
}

impl ValidationResult {
    fn ok() -> Self {
        ValidationResult {
            allowed: true,
            reason: None,
        }
    }

    fn reject(reason: String) -> Self {
        ValidationResult {
            allowed: false,
            reason: Some(reason),
        }
    }
}

/// Validate that the extension is in the whitelist.
pub fn validate_extension(file_name: &str) -> bool {
    let ext = file_name
        .rsplit('.')
        .next()
        .map(|e| e.to_lowercase())
        .unwrap_or_default();
    ALLOWED_TYPES.iter().any(|t| t.extensions.contains(&ext.as_str()))
}

/// Validate that the file bytes match a known magic byte signature.
pub fn validate_magic_bytes(bytes: &[u8]) -> bool {
    ALLOWED_TYPES.iter().any(|t| {
        if bytes.len() < t.signature_len {
            return false;
        }
        bytes[..t.signature_len] == t.signature[..]
    })
}

/// Full upload validation: extension whitelist + magic bytes.
pub fn validate_upload(file_name: &str, file_bytes: &[u8]) -> ValidationResult {
    if !validate_extension(file_name) {
        return ValidationResult::reject(format!(
            "File type not allowed: '{}'. Allowed types: PDF, PNG, JPG, JPEG, DOCX, XLSX",
            file_name
        ));
    }

    if !validate_magic_bytes(file_bytes) {
        return ValidationResult::reject(format!(
            "File content does not match the declared extension: '{}'. Magic bytes validation failed.",
            file_name
        ));
    }

    ValidationResult::ok()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_valid_extension_pdf() {
        assert!(validate_extension("document.pdf"));
    }

    #[test]
    fn test_valid_extension_png() {
        assert!(validate_extension("image.png"));
    }

    #[test]
    fn test_valid_extension_jpg() {
        assert!(validate_extension("photo.jpg"));
    }

    #[test]
    fn test_valid_extension_jpeg() {
        assert!(validate_extension("photo.jpeg"));
    }

    #[test]
    fn test_valid_extension_docx() {
        assert!(validate_extension("report.docx"));
    }

    #[test]
    fn test_valid_extension_xlsx() {
        assert!(validate_extension("spreadsheet.xlsx"));
    }

    #[test]
    fn test_invalid_extension_html() {
        assert!(!validate_extension("page.html"));
    }

    #[test]
    fn test_invalid_extension_exe() {
        assert!(!validate_extension("virus.exe"));
    }

    #[test]
    fn test_invalid_extension_svg() {
        assert!(!validate_extension("image.svg"));
    }

    #[test]
    fn test_magic_bytes_pdf() {
        let bytes = b"%PDF-1.4\n...";
        assert!(validate_magic_bytes(bytes));
    }

    #[test]
    fn test_magic_bytes_png() {
        let bytes = &[0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00];
        assert!(validate_magic_bytes(bytes));
    }

    #[test]
    fn test_magic_bytes_jpg() {
        let bytes = &[0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10];
        assert!(validate_magic_bytes(bytes));
    }

    #[test]
    fn test_magic_bytes_zip() {
        let bytes = &[0x50, 0x4B, 0x03, 0x04, 0x00, 0x00];
        assert!(validate_magic_bytes(bytes));
    }

    #[test]
    fn test_magic_bytes_html_passed_as_pdf_fails() {
        let bytes = b"<html><script>alert(1)</script></html>";
        assert!(!validate_magic_bytes(bytes));
    }

    #[test]
    fn test_full_validation_valid() {
        let result = validate_upload("doc.pdf", b"%PDF-1.4");
        assert!(result.allowed);
        assert!(result.reason.is_none());
    }

    #[test]
    fn test_full_validation_invalid_extension() {
        let result = validate_upload("virus.html", b"%PDF-1.4");
        assert!(!result.allowed);
        assert!(result.reason.is_some());
        assert!(result.reason.unwrap().contains("not allowed"));
    }

    #[test]
    fn test_full_validation_mismatch() {
        // PNG bytes but claiming to be PDF
        let result = validate_upload("doc.pdf", &[0x89, 0x50, 0x4E, 0x47]);
        assert!(!result.allowed);
        assert!(result.reason.is_some());
    }
}
