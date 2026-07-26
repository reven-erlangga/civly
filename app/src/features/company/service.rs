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

        let mut active: company::ActiveModel = existing.into();
        active.code = Set(code);
        active.name = Set(name);
        active.full_address = Set(full_address);
        active.email_contact_id = Set(email_contact_id);
        active.phone_contact_id = Set(phone_contact_id);
        active.fax_contact_id = Set(fax_contact_id);
        active.website = Set(website);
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
    use crate::entity::contact;
    use crate::services::redis::CacheClient;
    use sea_orm::Database;

    fn build_app_state() -> Option<AppState> {
        let db_url = std::env::var("DATABASE_URL")
            .unwrap_or_else(|_| "postgres://postgres:postgres@localhost:5432/civly_db".to_string());
        let redis_url =
            std::env::var("REDIS_URL").unwrap_or_else(|_| "redis://127.0.0.1:6379".to_string());

        let rt = tokio::runtime::Runtime::new().ok()?;
        let db = rt.block_on(async { Database::connect(&db_url).await.ok() })?;
        let redis_client = redis::Client::open(redis_url).ok()?;
        let cache = CacheClient::from_env();

        Some(AppState {
            redis_client,
            cache,
            db,
            db_pool: todo!("tests need db_pool"),
            mongo_client: todo!("tests need mongo"),
        })
    }

    #[rocket::async_test]
    async fn test_company_service_create_and_update() {
        // Skip if no DB connection
        // This is a placeholder; real integration tests need proper AppState setup
        println!("Integration test skipped — needs AppState builder with db_pool");
    }
}
