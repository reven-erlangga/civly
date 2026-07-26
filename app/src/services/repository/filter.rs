/// Filter building utilities for SQL queries.
///
/// Provides safe, parameterized filter construction with column whitelisting.

/// Filter operators for query conditions.
#[derive(Debug, Clone, PartialEq)]
pub enum FilterOp {
    /// Equality (=)
    Eq,
    /// Greater than or equal (>=)
    Gte,
    /// Less than or equal (<=)
    Lte,
    /// Case-insensitive LIKE (%value%)
    Like,
}

/// A single filter clause: field, operator, value.
#[derive(Debug, Clone)]
pub struct FilterClause {
    pub field: String,
    pub op: FilterOp,
    pub value: String,
}

/// Build WHERE clause from filters with column whitelisting.
///
/// Returns (where_sql, param_values) where param_values are the bind values.
/// Enum columns are automatically cast to `::text` for string comparison.
pub fn build_where_clause(
    filters: &[FilterClause],
    allowed_columns: &[&str],
    enum_columns: &[&str],
) -> (String, Vec<String>) {
    let mut where_parts = Vec::new();
    let mut param_values = Vec::new();
    let mut param_idx = 1usize;

    for fc in filters {
        // Skip non-whitelisted columns
        if !allowed_columns.contains(&fc.field.as_str()) {
            continue;
        }

        // Cast enum columns to text for string comparison
        let col_expr = if enum_columns.contains(&fc.field.as_str()) {
            format!("{}::text", fc.field)
        } else {
            fc.field.clone()
        };

        let clause = match fc.op {
            FilterOp::Eq => format!("{} = ${}", col_expr, param_idx),
            FilterOp::Gte => format!("{} >= ${}", col_expr, param_idx),
            FilterOp::Lte => format!("{} <= ${}", col_expr, param_idx),
            FilterOp::Like => format!("{} ILIKE ${}", col_expr, param_idx),
        };

        where_parts.push(clause);
        param_values.push(resolve_bind_value(fc));
        param_idx += 1;
    }

    let where_sql = if where_parts.is_empty() {
        String::new()
    } else {
        format!(" WHERE {}", where_parts.join(" AND "))
    };

    (where_sql, param_values)
}

/// Resolve a filter's bind value. For LIKE, wraps as `%value%`.
fn resolve_bind_value(fc: &FilterClause) -> String {
    match fc.op {
        FilterOp::Like => format!("%{}%", fc.value),
        _ => fc.value.clone(),
    }
}
