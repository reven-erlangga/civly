//! Unit tests for pure utility functions: imagekit URL building, SQL filter
//! and sort clause builders.

use crate::services::imagekit::ImageKitClient;
use crate::services::imagekit::transform::ImagePreset;
use crate::services::imagekit::compress::CompressionQuality;
use crate::services::repository::filter::{build_where_clause, FilterClause, FilterOp};
use crate::services::repository::sort::{build_order_clause, parse_sort};

fn client() -> ImageKitClient {
    ImageKitClient {
        client: reqwest::Client::new(),
        public_key: "".to_string(),
        private_key: "".to_string(),
        url_endpoint: "https://ik.imagekit.io/civly/".to_string(),
        upload_base_url: "https://upload.imagekit.io".to_string(),
    }
}

#[test]
fn test_transform_presets() {
    let c = client();
    assert_eq!(
        c.transform_to_preset("/img.jpg", ImagePreset::Thumbnail),
        "https://ik.imagekit.io/civly/tr:w-64,h-64,fo-auto,c-maintain_ratio,f-webp,img.jpg"
    );
    assert_eq!(
        c.transform_to_preset("/img.jpg", ImagePreset::Large),
        "https://ik.imagekit.io/civly/tr:w-1200,c-at_max,f-webp,img.jpg"
    );
    assert_eq!(
        c.transform("/img.jpg", 400, 300),
        "https://ik.imagekit.io/civly/tr:w-400,h-300,fo-auto,c-maintain_ratio,f-webp,img.jpg"
    );
    assert_eq!(
        c.transform_width("/img.jpg", 800),
        "https://ik.imagekit.io/civly/tr:w-800,c-at_max,f-webp,img.jpg"
    );
}

#[test]
fn test_compress_quality() {
    let c = client();
    assert_eq!(CompressionQuality::Maximum.value(), 20);
    assert_eq!(CompressionQuality::High.value(), 40);
    assert_eq!(CompressionQuality::Medium.value(), 60);
    assert_eq!(CompressionQuality::Low.value(), 80);
    assert_eq!(CompressionQuality::Custom(200).value(), 100);
    assert_eq!(CompressionQuality::Custom(0).value(), 1);

    assert_eq!(
        c.compress("/img.jpg", CompressionQuality::High),
        "https://ik.imagekit.io/civly/tr:q-40,f-webp,img.jpg"
    );
    assert_eq!(
        c.compress_maximum("/img.jpg"),
        "https://ik.imagekit.io/civly/tr:q-20,fo-auto,c-maintain_ratio,f-webp,img.jpg"
    );
    assert_eq!(
        c.compress_and_transform("/img.jpg", CompressionQuality::High, 800, 600),
        "https://ik.imagekit.io/civly/tr:w-800,h-600,q-40,fo-auto,c-maintain_ratio,f-webp,img.jpg"
    );
}

#[test]
fn test_convert() {
    let c = client();
    assert_eq!(c.convert_to_webp("/img.jpg"), "https://ik.imagekit.io/civly/tr:f-webp,img.jpg");
    assert_eq!(c.convert_with_quality("/img.png", 60), "https://ik.imagekit.io/civly/tr:q-60,f-webp,img.png");
    assert_eq!(c.convert_to_webp_lossless("/img.png"), "https://ik.imagekit.io/civly/tr:q-100,lo-true,f-webp,img.png");

    let variants = c.get_format_variants("/img.jpg");
    assert!(variants.contains_key("webp"));
    assert!(variants.contains_key("original"));
}

#[test]
fn test_build_where_clause() {
    // Whitelisted column
    let (sql, params) = build_where_clause(
        &[FilterClause { field: "status".into(), op: FilterOp::Eq, value: "active".into() }],
        &["status", "title"],
        &["status"],
    );
    assert_eq!(sql, " WHERE status::text = $1");
    assert_eq!(params, vec!["active"]);

    // LIKE wraps value
    let (sql, params) = build_where_clause(
        &[FilterClause { field: "title".into(), op: FilterOp::Like, value: "foo".into() }],
        &["title"],
        &[],
    );
    assert_eq!(sql, " WHERE title ILIKE $1");
    assert_eq!(params, vec!["%foo%"]);

    // Non-whitelisted column skipped
    let (sql, params) = build_where_clause(
        &[FilterClause { field: "id".into(), op: FilterOp::Eq, value: "1".into() }],
        &["status"],
        &[],
    );
    assert_eq!(sql, "");
    assert!(params.is_empty());

    // Multiple clauses joined by AND
    let (sql, _) = build_where_clause(
        &[
            FilterClause { field: "a".into(), op: FilterOp::Gte, value: "1".into() },
            FilterClause { field: "b".into(), op: FilterOp::Lte, value: "2".into() },
        ],
        &["a", "b"],
        &[],
    );
    assert_eq!(sql, " WHERE a >= $1 AND b <= $2");
}

#[test]
fn test_build_order_clause() {
    assert_eq!(build_order_clause(Some("name"), false, &["name", "id"], "id", true), " ORDER BY name ASC");
    assert_eq!(build_order_clause(Some("name"), true, &["name", "id"], "id", true), " ORDER BY name DESC");
    // Non-whitelisted -> default
    assert_eq!(build_order_clause(Some("evil"), true, &["name"], "id", true), " ORDER BY id DESC");
    // None -> default
    assert_eq!(build_order_clause(None, false, &["name"], "created_at", false), " ORDER BY created_at ASC");
}

#[test]
fn test_parse_sort() {
    assert_eq!(parse_sort(""), None);
    assert_eq!(parse_sort("name"), Some(("name".to_string(), false)));
    assert_eq!(parse_sort("-created_at"), Some(("created_at".to_string(), true)));
}

#[test]
fn test_imagekit_error_display() {
    use crate::services::imagekit::ImageKitError;
    assert_eq!(ImageKitError::Network("down".into()).to_string(), "Network error: down");
    assert_eq!(ImageKitError::Api { status: 500, message: "boom".into() }.to_string(), "API error (500): boom");
    assert_eq!(ImageKitError::Parse("bad".into()).to_string(), "Parse error: bad");
}

#[test]
fn test_build_url() {
    let c = client();
    assert_eq!(c.build_url("/x.jpg", "w-100"), "https://ik.imagekit.io/civly/tr:w-100,x.jpg");
    assert_eq!(c.build_url("x.jpg", "q-80"), "https://ik.imagekit.io/civly/tr:q-80,x.jpg");
}
