use crate::entity::company;
use crate::features::company::types::{Company, CreateCompanyInput, UpdateCompanyInput};
use crate::features::contact::service::{ContactService, Contactable};
use crate::features::contact::types::ContactType;
use crate::features::logs::log_action_to_redis;
use crate::repository::base::BaseRepository;
use crate::repository::company_repo::CompanyRepository;
use crate::AppState;
use async_graphql::Result as FieldResult;
use redis::AsyncCommands;
use sea_orm::*;

pub struct CompanyService;

impl Contactable for CreateCompanyInput {
    fn email_contact(&self) -> (Option<&str>, Option<uuid::Uuid>) {
        (self.email.as_deref(), None)
    }
    fn phone_contact(&self) -> (Option<&str>, Option<uuid::Uuid>) {
        (self.phone.as_deref(), None)
    }
    fn fax_contact(&self) -> (Option<&str>, Option<uuid::Uuid>) {
        (self.fax.as_deref(), None)
    }
}

impl CompanyService {
    pub async fn find_all(state: &AppState) -> FieldResult<Vec<Company>> {
        let models = CompanyRepository::find_all(state)
            .await
            .map_err(|e| async_graphql::Error::new(format!("Database error: {}", e)))?;
        Ok(models.into_iter().map(Into::into).collect())
    }

    pub async fn find_by_id(state: &AppState, id: uuid::Uuid) -> FieldResult<Company> {
        let model = CompanyRepository::find_by_id(state, id)
            .await
            .map_err(|e| async_graphql::Error::new(format!("Database error: {}", e)))?
            .ok_or_else(|| async_graphql::Error::new("Company not found"))?;
        Ok(model.into())
    }

    pub async fn search(state: &AppState, query: &str) -> FieldResult<Vec<Company>> {
        let models = CompanyRepository::find_by_name(state, query)
            .await
            .map_err(|e| async_graphql::Error::new(format!("Database error: {}", e)))?;
        Ok(models.into_iter().map(Into::into).collect())
    }

    pub async fn delete(state: &AppState, id: uuid::Uuid) -> FieldResult<bool> {
        let deleted = CompanyRepository::delete(state, id)
            .await
            .map_err(|e| async_graphql::Error::new(format!("Database error: {}", e)))?;
        if deleted {
            log_action_to_redis(&state.redis_client, &format!("Deleted Company: id={}", id)).await;
        }
        Ok(deleted)
    }

    pub async fn create(
        state: &AppState,
        idempotency_key: Option<&str>,
        input: CreateCompanyInput,
    ) -> FieldResult<Company> {
        // Idempotency check
        if let Some(key) = idempotency_key {
            let cache_key = format!("idempotency:company:{}", key);
            if let Ok(mut conn) = state.redis_client.get_multiplexed_tokio_connection().await {
                let cached_val: Result<String, redis::RedisError> = conn.get(&cache_key).await;
                if let Ok(json_str) = cached_val {
                    if let Ok(cached_company) = serde_json::from_str::<Company>(&json_str) {
                        return Ok(cached_company);
                    }
                }
            }
        }

        // Sync contacts automatically using the Contactable trait
        let synced = ContactService::sync_all(state, &input).await?;

        let new_id = uuid::Uuid::new_v4();
        let now = chrono::Utc::now();
        let model = company::ActiveModel {
            id: Set(new_id),
            code: Set(input.code.clone()),
            name: Set(input.name.clone()),
            full_address: Set(input.full_address.clone()),
            email_contact_id: Set(synced.email_contact_id),
            phone_contact_id: Set(synced.phone_contact_id),
            fax_contact_id: Set(synced.fax_contact_id),
            website: Set(input.website.clone()),
            industry: Set(input.industry.clone()),
            city: Set(input.city.clone()),
            province: Set(input.province.clone()),
            country: Set(input.country.clone()),
            postal_code: Set(input.postal_code.clone()),
            legal_entity: Set(input.legal_entity.clone()),
            founded_year: Set(input.founded_year),
            employees_count: Set(input.employees_count),
            status: Set(input.status.clone().or(Some("active".to_string()))),
            description: Set(input.description.clone()),
            logo: Set(input.logo.clone()),
            tax_id: Set(input.tax_id.clone()),
            created_at: Set(now),
            updated_at: Set(now),
        };

        let saved = model.insert(&state.db).await?;
        let company: Company = saved.into();

        log_action_to_redis(
            &state.redis_client,
            &format!("Created Company: '{}'", company.name),
        )
        .await;

        // Cache for idempotency
        if let Some(key) = idempotency_key {
            let cache_key = format!("idempotency:company:{}", key);
            if let Ok(mut conn) = state.redis_client.get_multiplexed_tokio_connection().await {
                if let Ok(json_str) = serde_json::to_string(&company) {
                    let _: Result<(), redis::RedisError> =
                        conn.set_ex(&cache_key, json_str, 86400).await;
                }
            }
        }

        Ok(company)
    }

    pub async fn update(
        state: &AppState,
        id: uuid::Uuid,
        input: UpdateCompanyInput,
    ) -> FieldResult<Company> {
        // Fetch existing record
        let existing = company::Entity::find_by_id(id)
            .one(&state.db)
            .await?
            .ok_or_else(|| async_graphql::Error::new("Company not found"))?;

        // Merge contacts: if contact updates are provided, sync them
        let email_contact_id = match input.email {
            Some(ref val) => {
                ContactService::sync_contact_field(
                    state,
                    existing.email_contact_id,
                    Some(val),
                    ContactType::Email,
                )
                .await?
            }
            None => existing.email_contact_id,
        };

        let phone_contact_id = match input.phone {
            Some(ref val) => {
                ContactService::sync_contact_field(
                    state,
                    existing.phone_contact_id,
                    Some(val),
                    ContactType::Phone,
                )
                .await?
            }
            None => existing.phone_contact_id,
        };

        let fax_contact_id = match input.fax {
            Some(ref val) => {
                ContactService::sync_contact_field(
                    state,
                    existing.fax_contact_id,
                    Some(val),
                    ContactType::Fax,
                )
                .await?
            }
            None => existing.fax_contact_id,
        };

        // Merge other columns — clone existing first to avoid partial move
        let code = input.code.clone().or(existing.code.clone());
        let name = input.name.clone().unwrap_or(existing.name.clone());
        let full_address = input.full_address.clone().or(existing.full_address.clone());
        let website = input.website.clone().or(existing.website.clone());
        let industry = input.industry.clone().or(existing.industry.clone());
        let city = input.city.clone().or(existing.city.clone());
        let province = input.province.clone().or(existing.province.clone());
        let country = input.country.clone().or(existing.country.clone());
        let postal_code = input.postal_code.clone().or(existing.postal_code.clone());
        let legal_entity = input.legal_entity.clone().or(existing.legal_entity.clone());
        let founded_year = input.founded_year.or(existing.founded_year);
        let employees_count = input.employees_count.or(existing.employees_count);
        let status = input.status.clone().or(existing.status.clone());
        let description = input.description.clone().or(existing.description.clone());
        let logo = input.logo.clone().or(existing.logo.clone());
        let tax_id = input.tax_id.clone().or(existing.tax_id.clone());

        let mut active: company::ActiveModel = existing.into();
        active.code = Set(code);
        active.name = Set(name);
        active.full_address = Set(full_address);
        active.email_contact_id = Set(email_contact_id);
        active.phone_contact_id = Set(phone_contact_id);
        active.fax_contact_id = Set(fax_contact_id);
        active.website = Set(website);
        active.industry = Set(industry);
        active.city = Set(city);
        active.province = Set(province);
        active.country = Set(country);
        active.postal_code = Set(postal_code);
        active.legal_entity = Set(legal_entity);
        active.founded_year = Set(founded_year);
        active.employees_count = Set(employees_count);
        active.status = Set(status);
        active.description = Set(description);
        active.logo = Set(logo);
        active.tax_id = Set(tax_id);
        active.updated_at = Set(chrono::Utc::now());

        let updated = active.update(&state.db).await?;
        let company: Company = updated.into();

        log_action_to_redis(
            &state.redis_client,
            &format!("Updated Company: '{}'", company.name),
        )
        .await;
        Ok(company)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    async fn get_test_state() -> Option<AppState> {
        crate::test_helpers::get_test_state().await
    }

    #[rocket::async_test]
    async fn test_company_e2e_create_search_update_delete() {
        // ── Setup ──
        let Some(state) = get_test_state().await else {
            eprintln!("SKIP: no DB/Redis connection available");
            return;
        };

        // ── CREATE ──
        let input = CreateCompanyInput {
            code: Some(format!("E2E-TEST-{}", uuid::Uuid::new_v4())),
            name: "E2E Test Company".to_string(),
            full_address: Some("Jl. Testing No. 123".to_string()),
            email: Some("e2e@test.com".to_string()),
            phone: Some("+62811223344".to_string()),
            fax: None,
            website: Some("https://e2etest.com".to_string()),
            industry: Some("Teknologi".to_string()),
            city: Some("Jakarta".to_string()),
            province: Some("DKI Jakarta".to_string()),
            country: Some("Indonesia".to_string()),
            postal_code: Some("12190".to_string()),
            legal_entity: Some("PT".to_string()),
            founded_year: Some(2018),
            employees_count: Some(120),
            status: Some("active".to_string()),
            description: Some("Perusahaan uji".to_string()),
            logo: None,
            tax_id: Some("00.000.000.0-000.000".to_string()),
        };

        let created = CompanyService::create(&state, None, input)
            .await
            .expect("CREATE should succeed");
        assert_eq!(created.name, "E2E Test Company");
        assert!(created.code.as_deref().unwrap_or("").contains("E2E-TEST-"), "code should contain E2E-TEST- prefix");
        assert_eq!(created.website.as_deref(), Some("https://e2etest.com"));
        eprintln!("CREATED company id={}", created.id);

        // ── SEARCH ──
        let search_results = CompanyService::search(&state, "E2E")
            .await
            .expect("SEARCH should succeed");
        assert!(!search_results.is_empty(), "search should find results");
        let found = search_results.iter().any(|c| c.id == created.id);
        assert!(found, "created company should appear in search");

        // ── UPDATE ──
        let update_input = UpdateCompanyInput {
            code: Some(format!("E2E-UPDATED-{}", uuid::Uuid::new_v4())),
            name: Some("E2E Test Company (Updated)".to_string()),
            full_address: None,
            email: None,
            phone: None,
            fax: None,
            website: Some("https://e2e-updated.com".to_string()),
            industry: None,
            city: None,
            province: Some("Jawa Barat".to_string()),
            country: None,
            postal_code: None,
            legal_entity: None,
            founded_year: None,
            employees_count: None,
            status: None,
            description: None,
            logo: None,
            tax_id: None,
        };

        let updated = CompanyService::update(&state, created.id, update_input)
            .await
            .expect("UPDATE should succeed");
        assert_eq!(updated.name, "E2E Test Company (Updated)");
        assert!(updated.code.as_deref().unwrap_or("").contains("E2E-UPDATED-"), "code should contain E2E-UPDATED- prefix");
        assert_eq!(updated.website.as_deref(), Some("https://e2e-updated.com"));
        eprintln!("UPDATED company id={}", updated.id);

        // ── DELETE ──
        let deleted = CompanyService::delete(&state, created.id)
            .await
            .expect("DELETE should succeed");
        assert!(deleted, "delete should return true");

        // ── VERIFY DELETION ──
        let after_delete = CompanyService::find_by_id(&state, created.id).await;
        assert!(after_delete.is_err(), "finding deleted company should fail");
        eprintln!("DELETED company id={} — verified gone", created.id);

        eprintln!("PASS: test_company_e2e_create_search_update_delete");
    }
}

