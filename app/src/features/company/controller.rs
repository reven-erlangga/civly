use crate::features::auth::TokenGuard;
use crate::features::company::service::CompanyService;
use crate::features::company::types::{Company, CreateCompanyInput, UpdateCompanyInput};
use crate::idempotency::IdempotencyKey;
use crate::AppState;
use async_graphql::{Context, Object, Result as FieldResult};

// ======================== QUERIES (GraphQL Resolvers) ========================

#[derive(Default)]
pub struct CompanyQuery;

#[Object(guard = "TokenGuard::new()")]
impl CompanyQuery {
    /// Fetch all companies, ordered alphabetically by name.
    async fn companies(&self, ctx: &Context<'_>) -> FieldResult<Vec<Company>> {
        let state = ctx.data::<AppState>()?;
        CompanyService::find_all(state).await
    }

    /// Fetch a single company by its UUID.
    async fn company(&self, ctx: &Context<'_>, id: uuid::Uuid) -> FieldResult<Company> {
        let state = ctx.data::<AppState>()?;
        CompanyService::find_by_id(state, id).await
    }

    /// Search companies by name, code, or address fragment.
    async fn companies_search(
        &self,
        ctx: &Context<'_>,
        query: String,
    ) -> FieldResult<Vec<Company>> {
        let state = ctx.data::<AppState>()?;
        CompanyService::search(state, &query).await
    }
}

// ======================== MUTATIONS (GraphQL Resolvers) ========================

#[derive(Default)]
pub struct CompanyMutation;

#[Object(guard = "TokenGuard::new()")]
impl CompanyMutation {
    /// Create a new company with automatic contact synchronization.
    /// Supports idempotency via the `X-Idempotency-Key` header.
    async fn create_company(
        &self,
        ctx: &Context<'_>,
        company_data: CreateCompanyInput,
    ) -> FieldResult<Company> {
        let state = ctx.data::<AppState>()?;
        let idempotency = ctx.data::<IdempotencyKey>()?;

        CompanyService::create(state, idempotency.0.as_deref(), company_data).await
    }

    /// Update an existing company. Only provided fields are overwritten.
    /// Contact records are automatically re-synchronized.
    async fn update_company(
        &self,
        ctx: &Context<'_>,
        id: uuid::Uuid,
        company_data: UpdateCompanyInput,
    ) -> FieldResult<Company> {
        let state = ctx.data::<AppState>()?;

        CompanyService::update(state, id, company_data).await
    }

    /// Delete a company by its UUID.
    async fn delete_company(
        &self,
        ctx: &Context<'_>,
        id: uuid::Uuid,
    ) -> FieldResult<bool> {
        let state = ctx.data::<AppState>()?;
        CompanyService::delete(state, id).await
    }
}
