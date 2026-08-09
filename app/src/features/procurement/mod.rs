pub mod auth;
pub mod service;
pub mod types;

#[cfg(test)]
mod tests;

#[cfg(test)]
pub mod types_tests;

use crate::features::activity::{Activity, ActivityService};
use crate::idempotency::IdempotencyKey;
use crate::AppState;
use async_graphql::{Context, Object, Result as FieldResult};
use redis::AsyncCommands;

pub use auth::AdminUser;
pub use service::ProcurementService;
pub use types::{
    Client, ClientType, CreateClientInput, CreateClientTypeInput, CreateOfficerInput,
    CreateProcurementAssetInput, CreateProcurementDocumentInput, CreateProcurementFormInput,
    CreateProcurementInput, CreateProcurementMilestoneInput, CreateProcurementTypeInput, Material,
    MaterialInput, Milestone, MilestoneInput, Officer, Procurement, ProcurementAsset,
    ProcurementDocument, ProcurementForm, ProcurementMilestone, ProcurementPriority,
    ProcurementStatus, ProcurementType, UpdateProcurementAssetInput, UpdateProcurementInput,
    UpdateProcurementMilestoneInput,
};

fn resolve_admin(_ctx: &Context<'_>) -> FieldResult<AdminUser> {
    // Auth removed: return a default superadmin so all data is accessible.
    Ok(AdminUser {
        id: uuid::Uuid::new_v4(),
        username: "local".into(),
        client_id: None,
        role: "superadmin".into(),
    })
}

#[derive(Default)]
pub struct ProcurementQuery;

#[Object]
impl ProcurementQuery {
    async fn client_types(&self, ctx: &Context<'_>) -> FieldResult<Vec<ClientType>> {
        let state = ctx.data::<AppState>()?;
        ProcurementService::find_all_client_types(state).await
    }

    async fn clients(&self, ctx: &Context<'_>) -> FieldResult<Vec<Client>> {
        let state = ctx.data::<AppState>()?;
        ProcurementService::find_all_clients(state).await
    }

    async fn procurement_types(&self, ctx: &Context<'_>) -> FieldResult<Vec<ProcurementType>> {
        let state = ctx.data::<AppState>()?;
        ProcurementService::find_all_procurement_types(state).await
    }

    async fn procurement_forms(&self, ctx: &Context<'_>) -> FieldResult<Vec<ProcurementForm>> {
        let state = ctx.data::<AppState>()?;
        ProcurementService::find_all_procurement_forms(state).await
    }

    async fn procurements(&self, ctx: &Context<'_>) -> FieldResult<Vec<Procurement>> {
        let state = ctx.data::<AppState>()?;
        let admin_user = resolve_admin(ctx)?;
        ProcurementService::find_all_procurements(state, &admin_user).await
    }

    async fn procurement_detail(
        &self,
        ctx: &Context<'_>,
        id: uuid::Uuid,
    ) -> FieldResult<Procurement> {
        let state = ctx.data::<AppState>()?;
        let admin_user = resolve_admin(ctx)?;
        ProcurementService::find_procurement_by_id(state, &admin_user, id).await
    }

    async fn officers(&self, ctx: &Context<'_>) -> FieldResult<Vec<Officer>> {
        let state = ctx.data::<AppState>()?;
        ProcurementService::find_all_officers(state).await
    }

    async fn officer_detail(&self, ctx: &Context<'_>, id: uuid::Uuid) -> FieldResult<Officer> {
        let state = ctx.data::<AppState>()?;
        ProcurementService::find_officer_by_id(state, id).await
    }

    async fn procurement_documents(
        &self,
        ctx: &Context<'_>,
        procurement_id: uuid::Uuid,
    ) -> FieldResult<Vec<ProcurementDocument>> {
        let state = ctx.data::<AppState>()?;
        let admin_user = resolve_admin(ctx)?;
        ProcurementService::find_procurement_by_id(state, &admin_user, procurement_id).await?;
        ProcurementService::find_documents_by_procurement(state, procurement_id).await
    }

    async fn procurement_milestones(
        &self,
        ctx: &Context<'_>,
        procurement_id: uuid::Uuid,
    ) -> FieldResult<Vec<ProcurementMilestone>> {
        let state = ctx.data::<AppState>()?;
        let admin_user = resolve_admin(ctx)?;
        ProcurementService::find_procurement_by_id(state, &admin_user, procurement_id).await?;
        ProcurementService::find_milestones_by_procurement(state, procurement_id).await
    }

    async fn procurement_assets(
        &self,
        ctx: &Context<'_>,
        procurement_id: uuid::Uuid,
    ) -> FieldResult<Vec<ProcurementAsset>> {
        let state = ctx.data::<AppState>()?;
        let admin_user = resolve_admin(ctx)?;
        ProcurementService::find_procurement_by_id(state, &admin_user, procurement_id).await?;
        ProcurementService::find_assets_by_procurement(state, procurement_id).await
    }

    async fn procurement_activities(
        &self,
        ctx: &Context<'_>,
        procurement_id: uuid::Uuid,
    ) -> FieldResult<Vec<Activity>> {
        let state = ctx.data::<AppState>()?;
        let admin_user = resolve_admin(ctx)?;
        ProcurementService::find_procurement_by_id(state, &admin_user, procurement_id).await?;
        ActivityService::find_by_procurement(state, procurement_id)
            .await
            .map_err(|e| async_graphql::Error::new(format!("Activity query failed: {}", e)))
    }
}

#[derive(Default)]
pub struct ProcurementMutation;

#[Object]
impl ProcurementMutation {
    async fn create_client_type(
        &self,
        ctx: &Context<'_>,
        input: CreateClientTypeInput,
    ) -> FieldResult<ClientType> {
        let state = ctx.data::<AppState>()?;
        ProcurementService::create_client_type(state, input).await
    }

    async fn create_client(
        &self,
        ctx: &Context<'_>,
        input: CreateClientInput,
    ) -> FieldResult<Client> {
        let state = ctx.data::<AppState>()?;
        ProcurementService::create_client(state, input).await
    }

    async fn create_procurement_type(
        &self,
        ctx: &Context<'_>,
        input: CreateProcurementTypeInput,
    ) -> FieldResult<ProcurementType> {
        let state = ctx.data::<AppState>()?;
        ProcurementService::create_procurement_type(state, input).await
    }

    async fn create_procurement_form(
        &self,
        ctx: &Context<'_>,
        input: CreateProcurementFormInput,
    ) -> FieldResult<ProcurementForm> {
        let state = ctx.data::<AppState>()?;
        ProcurementService::create_procurement_form(state, input).await
    }

    async fn create_officer(
        &self,
        ctx: &Context<'_>,
        input: CreateOfficerInput,
    ) -> FieldResult<Officer> {
        let state = ctx.data::<AppState>()?;
        ProcurementService::create_officer(state, input).await
    }

    async fn create_procurement(
        &self,
        ctx: &Context<'_>,
        input: CreateProcurementInput,
    ) -> FieldResult<Procurement> {
        let state = ctx.data::<AppState>()?;
        let admin_user = resolve_admin(ctx)?;
        let idempotency = ctx.data::<IdempotencyKey>()?;

        if let Some(ref key) = idempotency.0 {
            let cache_key = format!("idempotency:procurement:{}", key);
            if let Ok(mut conn) = state.redis_client.get_multiplexed_tokio_connection().await {
                let cached_val: Result<String, redis::RedisError> = conn.get(&cache_key).await;
                if let Ok(json_str) = cached_val {
                    if let Ok(cached_proc) = serde_json::from_str::<Procurement>(&json_str) {
                        return Ok(cached_proc);
                    }
                }
            }
        }

        let new_proc = ProcurementService::create_procurement(state, &admin_user, input).await?;

        if let Some(ref key) = idempotency.0 {
            let cache_key = format!("idempotency:procurement:{}", key);
            if let Ok(mut conn) = state.redis_client.get_multiplexed_tokio_connection().await {
                if let Ok(json_str) = serde_json::to_string(&new_proc) {
                    let _: Result<(), redis::RedisError> =
                        conn.set_ex(&cache_key, json_str, 86400).await;
                }
            }
        }

        Ok(new_proc)
    }

    async fn update_procurement(
        &self,
        ctx: &Context<'_>,
        id: uuid::Uuid,
        input: UpdateProcurementInput,
    ) -> FieldResult<Procurement> {
        let state = ctx.data::<AppState>()?;
        let admin_user = resolve_admin(ctx)?;
        ProcurementService::update_procurement(state, &admin_user, id, input).await
    }

    async fn delete_procurement(
        &self,
        ctx: &Context<'_>,
        id: uuid::Uuid,
    ) -> FieldResult<Procurement> {
        let state = ctx.data::<AppState>()?;
        let admin_user = resolve_admin(ctx)?;
        ProcurementService::delete_procurement(state, &admin_user, id).await
    }

    async fn add_procurement_document(
        &self,
        ctx: &Context<'_>,
        procurement_id: uuid::Uuid,
        input: CreateProcurementDocumentInput,
    ) -> FieldResult<ProcurementDocument> {
        let state = ctx.data::<AppState>()?;
        let admin_user = resolve_admin(ctx)?;
        ProcurementService::find_procurement_by_id(state, &admin_user, procurement_id).await?;
        ProcurementService::add_document(state, procurement_id, input).await
    }

    async fn delete_procurement_document(
        &self,
        ctx: &Context<'_>,
        id: uuid::Uuid,
    ) -> FieldResult<bool> {
        let state = ctx.data::<AppState>()?;
        ProcurementService::delete_document(state, id).await
    }

    async fn add_procurement_milestone(
        &self,
        ctx: &Context<'_>,
        procurement_id: uuid::Uuid,
        input: CreateProcurementMilestoneInput,
    ) -> FieldResult<ProcurementMilestone> {
        let state = ctx.data::<AppState>()?;
        let admin_user = resolve_admin(ctx)?;
        ProcurementService::find_procurement_by_id(state, &admin_user, procurement_id).await?;
        ProcurementService::add_milestone(state, procurement_id, input).await
    }

    async fn update_procurement_milestone(
        &self,
        ctx: &Context<'_>,
        id: uuid::Uuid,
        input: UpdateProcurementMilestoneInput,
    ) -> FieldResult<ProcurementMilestone> {
        let state = ctx.data::<AppState>()?;
        ProcurementService::update_milestone(state, id, input).await
    }

    async fn delete_procurement_milestone(
        &self,
        ctx: &Context<'_>,
        id: uuid::Uuid,
    ) -> FieldResult<bool> {
        let state = ctx.data::<AppState>()?;
        ProcurementService::delete_milestone(state, id).await
    }

    async fn add_procurement_asset(
        &self,
        ctx: &Context<'_>,
        procurement_id: uuid::Uuid,
        input: CreateProcurementAssetInput,
    ) -> FieldResult<ProcurementAsset> {
        let state = ctx.data::<AppState>()?;
        let admin_user = resolve_admin(ctx)?;
        ProcurementService::find_procurement_by_id(state, &admin_user, procurement_id).await?;
        ProcurementService::add_asset(state, procurement_id, input).await
    }

    async fn update_procurement_asset(
        &self,
        ctx: &Context<'_>,
        id: uuid::Uuid,
        input: UpdateProcurementAssetInput,
    ) -> FieldResult<ProcurementAsset> {
        let state = ctx.data::<AppState>()?;
        ProcurementService::update_asset(state, id, input).await
    }

    async fn delete_procurement_asset(
        &self,
        ctx: &Context<'_>,
        id: uuid::Uuid,
    ) -> FieldResult<bool> {
        let state = ctx.data::<AppState>()?;
        ProcurementService::delete_asset(state, id).await
    }
}
