/// Sort building utilities for SQL queries.
///
/// Provides safe ORDER BY clause construction with column whitelisting.

/// Build ORDER BY clause with column whitelisting.
///
/// Returns the ORDER BY SQL clause. Falls back to default sort if
/// the requested field is not in the allowed columns.
pub fn build_order_clause(
    sort_field: Option<&str>,
    sort_desc: bool,
    allowed_columns: &[&str],
    default_column: &str,
    default_desc: bool,
) -> String {
    let (col, desc) = match sort_field {
        Some(f) if allowed_columns.contains(&f) => (f, sort_desc),
        _ => (default_column, default_desc),
    };

    format!(" ORDER BY {} {}", col, if desc { "DESC" } else { "ASC" })
}

/// Parse sort parameter string.
///
/// Format: `field` for ASC, `-field` for DESC.
/// Returns (field_name, is_descending).
///
/// # Examples
/// ```ignore
/// parse_sort("name")       // Some(("name", false))
/// parse_sort("-created_at") // Some(("created_at", true))
/// parse_sort("")           // None
/// ```
pub fn parse_sort(sort: &str) -> Option<(String, bool)> {
    if sort.is_empty() {
        return None;
    }

    if sort.starts_with('-') {
        Some((sort[1..].to_string(), true))
    } else {
        Some((sort.to_string(), false))
    }
}
