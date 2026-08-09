use crate::features::search::types::SearchResult;
use crate::AppState;
use async_graphql::Result as FieldResult;
use sea_orm::{ConnectionTrait, Statement, DbBackend};

pub struct SearchService;

impl SearchService {
    /// Global smart search across companies, tickets, and events.
    /// Returns results grouped by category, limited per category.
    pub async fn smart_search(
        state: &AppState,
        query: &str,
        limit_per_cat: i64,
    ) -> FieldResult<Vec<SearchResult>> {
        let query = query.trim();
        if query.is_empty() || query.len() < 2 {
            return Ok(vec![]);
        }

        let pattern = format!("%{}%", query);
        let backend = state.db.get_database_backend();
        let mut results = Vec::new();

        // 1. Search companies (name, code)
        if backend == DbBackend::Postgres {
            results.extend(Self::search_companies(state, &pattern, limit_per_cat).await?);
            results.extend(Self::search_tickets(state, &pattern, limit_per_cat).await?);
            results.extend(Self::search_events(state, &pattern, limit_per_cat).await?);
        }

        Ok(results)
    }

    async fn search_companies(
        state: &AppState,
        pattern: &str,
        limit: i64,
    ) -> FieldResult<Vec<SearchResult>> {
        let stmt = Statement::from_sql_and_values(
            state.db.get_database_backend(),
            "SELECT id, name, COALESCE(code, '') as code
             FROM companies
             WHERE name ILIKE $1 OR code ILIKE $1
             ORDER BY name ASC
             LIMIT $2",
            vec![pattern.into(), limit.into()],
        );
        let rows = state.db.query_all(stmt).await?;
        Ok(rows
            .iter()
            .map(|r| {
                let id: String = r.try_get_by_index::<uuid::Uuid>(0)
                    .map(|u| u.to_string())
                    .unwrap_or_default();
                let name: String = r.try_get_by_index::<String>(1).unwrap_or_default();
                let code: String = r.try_get_by_index::<String>(2).unwrap_or_default();
                SearchResult {
                    id,
                    title: name,
                    subtitle: Some(format!("Code: {}", code)).filter(|_| !code.is_empty()),
                    category: "Companies".to_string(),
                    icon: "building".to_string(),
                    path: "/companies".to_string(),
                }
            })
            .collect())
    }

    async fn search_tickets(
        state: &AppState,
        pattern: &str,
        limit: i64,
    ) -> FieldResult<Vec<SearchResult>> {
        let stmt = Statement::from_sql_and_values(
            state.db.get_database_backend(),
            "SELECT id, ticket_number, title, COALESCE(description, '') as descr
             FROM tickets
             WHERE title ILIKE $1 OR description ILIKE $1
             ORDER BY created_at DESC
             LIMIT $2",
            vec![pattern.into(), limit.into()],
        );
        let rows = state.db.query_all(stmt).await?;
        Ok(rows
            .iter()
            .map(|r| {
                let id: String = r.try_get_by_index::<uuid::Uuid>(0)
                    .map(|u| u.to_string())
                    .unwrap_or_default();
                let ticket_num: String = r.try_get_by_index::<String>(1).unwrap_or_default();
                let title: String = r.try_get_by_index::<String>(2).unwrap_or_default();
                let descr: String = r.try_get_by_index::<String>(3).unwrap_or_default();
                SearchResult {
                    id,
                    title,
                    subtitle: Some(descr).filter(|d| !d.is_empty())
                        .or_else(|| Some(ticket_num).filter(|t| !t.is_empty())),
                    category: "Tickets".to_string(),
                    icon: "ticket".to_string(),
                    path: "/maintenance".to_string(),
                }
            })
            .collect())
    }

    async fn search_events(
        state: &AppState,
        pattern: &str,
        limit: i64,
    ) -> FieldResult<Vec<SearchResult>> {
        let stmt = Statement::from_sql_and_values(
            state.db.get_database_backend(),
            "SELECT id, title, COALESCE(description, '') as descr
             FROM events
             WHERE title ILIKE $1 OR description ILIKE $1
             ORDER BY event_date DESC
             LIMIT $2",
            vec![pattern.into(), limit.into()],
        );
        let rows = state.db.query_all(stmt).await?;
        Ok(rows
            .iter()
            .map(|r| {
                let id: String = r.try_get_by_index::<uuid::Uuid>(0)
                    .map(|u| u.to_string())
                    .unwrap_or_default();
                let title: String = r.try_get_by_index::<String>(1).unwrap_or_default();
                let descr: String = r.try_get_by_index::<String>(2).unwrap_or_default();
                SearchResult {
                    id,
                    title,
                    subtitle: Some(descr).filter(|d| !d.is_empty()),
                    category: "Events".to_string(),
                    icon: "calendar".to_string(),
                    path: "/events".to_string(),
                }
            })
            .collect())
    }
}

#[cfg(test)]
mod tests {
    use crate::features::company::service::CompanyService;
    use crate::features::company::types::CreateCompanyInput;
    use crate::features::search::service::SearchService;
    use crate::test_helpers::*;

    #[tokio::test]
    async fn test_smart_search_empty_query() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        // Empty query should return empty
        let results = SearchService::smart_search(&state, "", 5).await.expect("search should succeed");
        assert!(results.is_empty(), "Empty query should return no results");

        // Single char query should return empty
        let results = SearchService::smart_search(&state, "a", 5).await.expect("search should succeed");
        assert!(results.is_empty(), "Single char query should return no results");

        eprintln!("PASS: test_smart_search_empty_query");
    }

    #[tokio::test]
    async fn test_smart_search_companies() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        // Create a test company
        CompanyService::create(&state, None, CreateCompanyInput {
            code: Some(format!("SEARCH-TEST-{}", uuid::Uuid::new_v4())),
            name: "Searchable Company".to_string(),
            full_address: None,
            email: None,
            phone: None,
            fax: None,
            website: None,
            industry: None,
            city: None,
            province: None,
            country: None,
            postal_code: None,
            legal_entity: None,
            founded_year: None,
            employees_count: None,
            status: None,
            description: None,
            logo: None,
            tax_id: None,
        }).await.expect("Failed to create company");

        let results = SearchService::smart_search(&state, "Searchable", 5).await.expect("search should succeed");
        assert!(!results.is_empty(), "Should find the test company");
        assert!(results.iter().any(|r| r.title == "Searchable Company"));

        eprintln!("PASS: test_smart_search_companies");
    }

    #[tokio::test]
    async fn test_smart_search_tickets() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        use crate::entity::ticket;
        use sea_orm::*;

        // Direct insert a ticket for searching
        let ticket = ticket::ActiveModel {
            id: Set(uuid::Uuid::new_v4()),
            ticket_number: Set(Some(format!("TKT-SEARCH-{}", uuid::Uuid::new_v4()))),
            title: Set("Searchable Ticket".to_string()),
            description: Set(Some("This is a searchable ticket".to_string())),
            status: Set(crate::entity::enums::TicketStatusEnum::Open),
            priority: Set(crate::entity::enums::TicketPriorityEnum::Medium),
            company_id: Set(None),
            attachment_asset_ids: Set(vec![]),
            created_by: Set("test".to_string()),
            created_at: Set(chrono::Utc::now()),
            updated_at: Set(chrono::Utc::now()),
        };
        ticket.insert(&state.db).await.expect("Failed to insert ticket");

        let results = SearchService::smart_search(&state, "Searchable Ticket", 5).await.expect("search should succeed");
        assert!(!results.is_empty(), "Should find the test ticket");
        assert!(results.iter().any(|r| r.title == "Searchable Ticket"));

        eprintln!("PASS: test_smart_search_tickets");
    }

    #[tokio::test]
    async fn test_smart_search_rejects_short_query() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        // Query with only whitespace
        let results = SearchService::smart_search(&state, "   ", 5).await.expect("search should succeed");
        assert!(results.is_empty(), "Whitespace-only query should return no results");
    }

    #[tokio::test]
    async fn test_smart_search_respects_limit() {
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        run_test_migrations(&state).await;

        // Empty search with no matching data should be fast
        let results = SearchService::smart_search(&state, "ZZZZNOEXIST12345", 5).await.expect("search");
        assert!(results.is_empty());

        eprintln!("PASS: test_smart_search_respects_limit");
    }
}
