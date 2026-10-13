//! Tests for the company feature.
//!
//! `service.rs` already has one full create→search→update→delete round trip.
//! This file covers the paths that test leaves untouched: the standalone
//! `find_all` / `find_by_id` / `search` service calls (including their error
//! paths) and every `CompanyQuery` / `CompanyMutation` GraphQL resolver.

#[cfg(test)]
mod tests {
    use crate::features::company::types::{CreateCompanyInput, UpdateCompanyInput};
    use crate::features::company::service::CompanyService;
    use crate::graphql::{MutationRoot, QueryRoot, SubscriptionRoot};
    use crate::idempotency::IdempotencyKey;
    use crate::middleware::PcFingerprint;
    use crate::test_helpers::*;
    use crate::AppState;
    use async_graphql::Schema;
    use sea_orm::EntityTrait;

    // ── Fixtures ─────────────────────────────────────────────────────────────

    /// `CreateCompanyInput` with every optional column filled in, so field
    /// mapping mistakes surface as test failures rather than silent nulls.
    fn full_input(name: &str) -> CreateCompanyInput {
        CreateCompanyInput {
            code: Some(format!("CMP-{}", uuid::Uuid::new_v4())),
            name: name.to_string(),
            full_address: Some("Jl. Uji Coba No. 1".to_string()),
            email: Some("uji@example.com".to_string()),
            phone: Some("+62811000001".to_string()),
            fax: Some("+62811000002".to_string()),
            website: Some("https://uji.example.com".to_string()),
            industry: Some("Teknologi".to_string()),
            city: Some("Jakarta".to_string()),
            province: Some("DKI Jakarta".to_string()),
            country: Some("Indonesia".to_string()),
            postal_code: Some("10110".to_string()),
            legal_entity: Some("PT".to_string()),
            founded_year: Some(2015),
            employees_count: Some(42),
            status: Some("active".to_string()),
            description: Some("Perusahaan untuk pengujian".to_string()),
            logo: None,
            tax_id: Some("01.234.567.8-901.000".to_string()),
        }
    }

    /// A completely empty input — only `name` is required.
    fn minimal_input(name: &str) -> CreateCompanyInput {
        CreateCompanyInput {
            code: None,
            name: name.to_string(),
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
        }
    }

    /// An update that only touches `name`, to prove untouched columns survive.
    fn name_only_update(name: &str) -> UpdateCompanyInput {
        UpdateCompanyInput {
            code: None,
            name: Some(name.to_string()),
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
        }
    }

    async fn admin_state() -> Option<AppState> {
        let state = get_test_state().await?;
        run_test_migrations(&state).await;
        Some(state)
    }

    fn build_schema(state: AppState) -> Schema<QueryRoot, MutationRoot, SubscriptionRoot> {
        Schema::build(QueryRoot::default(), MutationRoot::default(), SubscriptionRoot::default())
            .data(state)
            .data(IdempotencyKey(None))
            .data(PcFingerprint(Some("test-fp".into())))
            .finish()
    }

    // ── Feature: CompanyService reads ───────────────────────────────────────

    #[rocket::async_test]
    async fn test_company_find_all_returns_created_companies() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        let a = CompanyService::create(&state, None, full_input("Find All Alpha"))
            .await
            .expect("create alpha");
        let b = CompanyService::create(&state, None, full_input("Find All Beta"))
            .await
            .expect("create beta");

        let all = CompanyService::find_all(&state).await.expect("find_all");
        assert!(
            all.iter().any(|c| c.id == a.id) && all.iter().any(|c| c.id == b.id),
            "find_all must include both created companies"
        );

        // An empty table yields an empty list, not an error.
        cleanup_tables(&state).await;
        let empty = CompanyService::find_all(&state).await.expect("find_all empty");
        assert!(empty.is_empty());
    }

    #[rocket::async_test]
    async fn test_company_find_by_id_success_and_not_found() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        let created = CompanyService::create(&state, None, full_input("Find By Id Co"))
            .await
            .expect("create");

        let found = CompanyService::find_by_id(&state, created.id)
            .await
            .expect("find_by_id should succeed");
        assert_eq!(found.id, created.id);
        assert_eq!(found.name, "Find By Id Co");
        assert_eq!(found.founded_year, Some(2015));
        assert_eq!(found.employees_count, Some(42));
        assert_eq!(found.legal_entity.as_deref(), Some("PT"));

        let err = CompanyService::find_by_id(&state, uuid::Uuid::new_v4())
            .await
            .expect_err("unknown id must error");
        assert!(
            err.message.contains("not found"),
            "error should mention not found, got: {}",
            err.message
        );
    }

    #[rocket::async_test]
    async fn test_company_search_matches_partial_name_and_returns_empty() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        let created = CompanyService::create(&state, None, full_input("Zeta-searchable Ltd"))
            .await
            .expect("create");

        // Partial, case-insensitive-ish fragment.
        let hits = CompanyService::search(&state, "searchable")
            .await
            .expect("search");
        assert!(
            hits.iter().any(|c| c.id == created.id),
            "partial name fragment should match"
        );

        let misses = CompanyService::search(&state, "zzz-no-such-company")
            .await
            .expect("search miss");
        assert!(
            misses.is_empty(),
            "no match must return an empty vec, not an error"
        );
    }

    #[rocket::async_test]
    async fn test_company_create_defaults_status_to_active() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        let created = CompanyService::create(&state, None, minimal_input("No Status Co"))
            .await
            .expect("create with minimal input");

        assert_eq!(
            created.status.as_deref(),
            Some("active"),
            "status must default to active"
        );
        assert!(created.code.is_none());
        assert!(created.tax_id.is_none());
        assert!(
            created.email_contact_id.is_none() && created.phone_contact_id.is_none(),
            "no contacts were supplied so none should be synced"
        );
        assert_eq!(
            created.email_contact_id, None,
            "minimal input must not create contact rows"
        );
    }

    #[rocket::async_test]
    async fn test_company_update_preserves_unspecified_fields() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        let created = CompanyService::create(&state, None, full_input("Preserve Original"))
            .await
            .expect("create");

        let updated = CompanyService::update(&state, created.id, name_only_update("Preserve Renamed"))
            .await
            .expect("update");

        assert_eq!(updated.name, "Preserve Renamed");
        assert_eq!(updated.city.as_deref(), Some("Jakarta"), "city must survive");
        assert_eq!(
            updated.tax_id.as_deref(),
            Some("01.234.567.8-901.000"),
            "tax_id must survive"
        );
        assert_eq!(updated.code, created.code, "code must survive");

        let err = CompanyService::update(&state, uuid::Uuid::new_v4(), name_only_update("Ghost"))
            .await
            .expect_err("updating an unknown id must error");
        assert!(err.message.contains("not found"));
    }

    #[rocket::async_test]
    async fn test_company_delete_returns_false_for_unknown_id() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        let deleted = CompanyService::delete(&state, uuid::Uuid::new_v4())
            .await
            .expect("delete should not error for an unknown id");
        assert!(!deleted, "unknown id must report false, not true");
    }

    #[rocket::async_test]
    async fn test_company_create_resyncs_contacts_on_update() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        let created = CompanyService::create(&state, None, full_input("Contact Sync Co"))
            .await
            .expect("create");
        let first_email_id = created
            .email_contact_id
            .expect("email contact should have been created");

        // Re-syncing an existing contact must update the same row in place.
        let mut update = name_only_update("Contact Sync Co");
        update.email = Some("baru@example.com".to_string());
        let updated = CompanyService::update(&state, created.id, update)
            .await
            .expect("update");

        assert_eq!(
            updated.email_contact_id,
            Some(first_email_id),
            "updating a contact must reuse the existing contact row, not create a new one"
        );

        let stored = crate::entity::contact::Entity::find_by_id(first_email_id)
            .one(&state.db)
            .await
            .expect("load contact")
            .expect("contact row should exist");
        assert_eq!(
            stored.censored.as_deref(),
            Some("bar***@example.com"),
            "the stored censored value must reflect the new email"
        );

        // `email` / `phone` / `fax` are GraphQL-only resolvers — check they
        // resolve through the schema too.
        let schema = build_schema(state.clone());
        let q = format!(
            r#"{{ company(id: "{}") {{ email {{ id censored }} phone {{ censored }} }} }}"#,
            created.id
        );
        let res = schema.execute(&q).await;
        assert!(res.errors.is_empty(), "contact accessors: {:?}", res.errors);
        let rows = res.data.into_json().unwrap();
        assert_eq!(rows["company"]["email"]["id"], first_email_id.to_string());
        assert_eq!(rows["company"]["email"]["censored"], "bar***@example.com");
        assert_eq!(
            rows["company"]["phone"]["censored"], "****0001",
            "phone is censored to its last 4 digits"
        );
    }

    // ── Feature: GraphQL resolvers ──────────────────────────────────────────

    #[rocket::async_test]
    async fn test_company_query_resolvers() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        cleanup_tables(&state).await;
        let schema = build_schema(state.clone());

        let created = CompanyService::create(&state, None, full_input("Resolver Co"))
            .await
            .expect("create");

        // companies
        let res = schema.execute("{ companies { id name status } }").await;
        assert!(res.errors.is_empty(), "companies errors: {:?}", res.errors);
        let rows = res.data.into_json().unwrap();
        let all = rows["companies"].as_array().unwrap();
        assert_eq!(all.len(), 1);
        assert_eq!(all[0]["name"], "Resolver Co");

        // company(id)
        let q = format!(r#"{{ company(id: "{}") {{ id name }} }}"#, created.id);
        let res = schema.execute(&q).await;
        assert!(res.errors.is_empty(), "company errors: {:?}", res.errors);
        let rows = res.data.into_json().unwrap();
        assert_eq!(rows["company"]["id"], created.id.to_string());

        // company(id) with an unknown uuid must surface a GraphQL error.
        let q = format!(r#"{{ company(id: "{}") {{ id }} }}"#, uuid::Uuid::new_v4());
        let res = schema.execute(&q).await;
        assert!(!res.errors.is_empty(), "unknown company id must error");

        // companiesSearch(query:)
        let res = schema
            .execute(r#"{ companiesSearch(query: "Resolver") { id name } }"#)
            .await;
        assert!(
            res.errors.is_empty(),
            "companiesSearch errors: {:?}",
            res.errors
        );
        let rows = res.data.into_json().unwrap();
        assert_eq!(rows["companiesSearch"].as_array().unwrap().len(), 1);
    }

    #[rocket::async_test]
    async fn test_company_mutation_resolvers() {
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        cleanup_tables(&state).await;
        let schema = build_schema(state.clone());

        let create = r#"mutation {
            createCompany(companyData: {
                name: "GraphQL Mutation Co",
                code: "GQL-1",
                city: "Bandung",
                status: "active"
            }) { id name city status }
        }"#;
        let res = schema.execute(create).await;
        assert!(res.errors.is_empty(), "create errors: {:?}", res.errors);
        let rows = res.data.into_json().unwrap();
        let id = rows["createCompany"]["id"].as_str().unwrap().to_string();
        assert_eq!(rows["createCompany"]["city"], "Bandung");

        let update = format!(
            r#"mutation {{ updateCompany(id: "{}", companyData: {{ province: "Jawa Barat" }}) {{ id province city }} }}"#,
            id
        );
        let res = schema.execute(&update).await;
        assert!(res.errors.is_empty(), "update errors: {:?}", res.errors);
        let rows = res.data.into_json().unwrap();
        assert_eq!(rows["updateCompany"]["province"], "Jawa Barat");
        assert_eq!(
            rows["updateCompany"]["city"], "Bandung",
            "partial update must keep city"
        );

        let del = format!(r#"mutation {{ deleteCompany(id: "{}") }}"#, id);
        let res = schema.execute(&del).await;
        assert!(res.errors.is_empty(), "delete errors: {:?}", res.errors);
        assert_eq!(res.data.into_json().unwrap()["deleteCompany"], true);

        let q = format!(r#"{{ company(id: "{}") {{ id }} }}"#, id);
        let res = schema.execute(&q).await;
        assert!(!res.errors.is_empty(), "deleted company must be gone");
    }

    #[rocket::async_test]
    async fn test_company_mutation_requires_idempotency_context() {
        // The resolver reads `IdempotencyKey` from the context. Building the
        // schema without it must produce a clean error rather than a panic,
        // because a caller may forget the header extractor.
        let Some(state) = admin_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };
        let schema = Schema::build(QueryRoot::default(), MutationRoot::default(), SubscriptionRoot::default())
            .data(state)
            .finish();

        let res = schema
            .execute(r#"mutation { createCompany(companyData: { name: "No Key Co" }) { id } }"#)
            .await;
        assert!(!res.errors.is_empty(), "missing context data must error");
        assert!(
            res.errors[0].message.to_lowercase().contains("idempotency"),
            "error should name the missing IdempotencyKey, got: {}",
            res.errors[0].message
        );
    }
}