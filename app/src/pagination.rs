use crate::services::repository::filter::{FilterClause, FilterOp};
use rocket::serde::Serialize;
use sqlx::PgPool;

#[derive(Serialize, Debug)]
#[serde(crate = "rocket::serde")]
pub struct PaginatedResponse<T: Serialize> {
    pub data: Vec<T>,
    pub page: i64,
    pub limit: i64,
    pub total: i64,
    pub total_pages: i64,
}

#[derive(Debug, Clone)]
pub struct PaginationParams {
    pub page: i64,
    pub limit: i64,
    pub sort_field: Option<String>,
    pub sort_desc: bool,
    pub filters: Vec<FilterClause>,
}

pub trait Paginable {
    fn allowed_columns() -> &'static [&'static str];
    fn base_select() -> &'static str;
    fn default_sort() -> (&'static str, bool);
    fn enum_columns() -> &'static [&'static str];
}

pub async fn paginate_query<T, P>(
    pool: &PgPool,
    params: &PaginationParams,
) -> Result<PaginatedResponse<T>, sqlx::Error>
where
    T: for<'r> sqlx::FromRow<'r, sqlx::postgres::PgRow> + Serialize + Send + Unpin,
    P: Paginable,
{
    let base_sql = P::base_select();
    let (default_sort_field, default_sort_desc) = P::default_sort();
    let sort_field = params.sort_field.as_deref().unwrap_or(default_sort_field);
    let order_dir = if params.sort_desc || (params.sort_field.is_none() && default_sort_desc) {
        "DESC"
    } else {
        "ASC"
    };

    let table = {
        let from_idx = base_sql
            .to_uppercase()
            .find("FROM ")
            .map(|i| i + 5)
            .unwrap_or(0);
        let rest = &base_sql[from_idx..];
        rest.split_whitespace().next().unwrap_or("")
    };

    let mut where_clauses = Vec::new();
    let mut bind_idx = 1u32;

    for f in &params.filters {
        let clause = match f.op {
            FilterOp::Eq => format!("{} = ${}", f.field, bind_idx),
            FilterOp::Gte => format!("{} >= ${}", f.field, bind_idx),
            FilterOp::Lte => format!("{} <= ${}", f.field, bind_idx),
            FilterOp::Like => format!("{} ILIKE ${}", f.field, bind_idx),
        };
        where_clauses.push(clause);
        bind_idx += 1;
    }

    let where_sql = if where_clauses.is_empty() {
        String::new()
    } else {
        format!(" WHERE {}", where_clauses.join(" AND "))
    };

    // Count query
    let count_sql = format!("SELECT COUNT(*) as count FROM {}{}", table, where_sql);
    let count_value: i64 = match bind_idx - 1 {
        0 => {
            sqlx::query_scalar::<_, i64>(&count_sql)
                .fetch_one(pool)
                .await?
        }
        _ => {
            let mut q = sqlx::query_scalar::<_, i64>(&count_sql);
            for f in &params.filters {
                q = q.bind(match f.op {
                    FilterOp::Like => format!("%{}%", f.value),
                    _ => f.value.clone(),
                });
            }
            q.fetch_one(pool).await?
        }
    };

    // Data query
    let offset = (params.page - 1) * params.limit;
    let data_sql = format!(
        "{} {} ORDER BY {} {} LIMIT {} OFFSET {}",
        base_sql, where_sql, sort_field, order_dir, params.limit, offset
    );

    let data: Vec<T> = match bind_idx - 1 {
        0 => sqlx::query_as::<_, T>(&data_sql).fetch_all(pool).await?,
        _ => {
            let mut q = sqlx::query_as::<_, T>(&data_sql);
            for f in &params.filters {
                q = q.bind(match f.op {
                    FilterOp::Like => format!("%{}%", f.value),
                    _ => f.value.clone(),
                });
            }
            q.fetch_all(pool).await?
        }
    };

    let total_pages = (count_value as f64 / params.limit as f64).ceil() as i64;

    Ok(PaginatedResponse {
        data,
        page: params.page,
        limit: params.limit,
        total: count_value,
        total_pages,
    })
}
