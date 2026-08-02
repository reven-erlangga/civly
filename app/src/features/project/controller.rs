use crate::features::auth::TokenGuard;
use crate::features::project::service::ProjectService;
use crate::features::project::types::{
    AddProjectDocumentInput, CreateProjectInput, Project, ProjectDocument, 
    ShareProjectDocumentResult, UpdateProjectDocumentInput, UpdateProjectInput,
};
use crate::AppState;
use async_graphql::{Context, Object, Result as FieldResult};

#[derive(Default)]
pub struct ProjectQuery;

#[Object]
impl ProjectQuery {
    #[graphql(guard = "TokenGuard::new()")]
    async fn projects(&self, ctx: &Context<'_>) -> FieldResult<Vec<Project>> {
        let state = ctx.data::<AppState>()?;
        ProjectService::list(state).await
    }

    #[graphql(guard = "TokenGuard::new()")]
    async fn project(&self, ctx: &Context<'_>, id: uuid::Uuid) -> FieldResult<Project> {
        let state = ctx.data::<AppState>()?;
        ProjectService::get_by_id(state, id).await
    }

    #[graphql(guard = "TokenGuard::new()")]
    async fn project_documents(&self, ctx: &Context<'_>, project_id: uuid::Uuid) -> FieldResult<Vec<ProjectDocument>> {
        let state = ctx.data::<AppState>()?;
        ProjectService::list_documents(state, project_id).await
    }

    /// Retrieve a shared document by its share token (no auth needed).
    async fn shared_project_document(&self, ctx: &Context<'_>, share_token: String) -> FieldResult<ProjectDocument> {
        let state = ctx.data::<AppState>()?;
        ProjectService::get_document_by_share_token(state, &share_token).await
    }
}

#[derive(Default)]
pub struct ProjectMutation;

#[Object(guard = "TokenGuard::new()")]
impl ProjectMutation {
    // ── Project CRUD ──
    async fn create_project(&self, ctx: &Context<'_>, input: CreateProjectInput) -> FieldResult<Project> {
        let state = ctx.data::<AppState>()?;
        ProjectService::create(state, input).await
    }

    async fn update_project(&self, ctx: &Context<'_>, id: uuid::Uuid, input: UpdateProjectInput) -> FieldResult<Project> {
        let state = ctx.data::<AppState>()?;
        ProjectService::update(state, id, input).await
    }

    async fn delete_project(&self, ctx: &Context<'_>, id: uuid::Uuid) -> FieldResult<bool> {
        let state = ctx.data::<AppState>()?;
        ProjectService::delete(state, id).await
    }

    // ── Document CRUD ──
    async fn add_project_document(&self, ctx: &Context<'_>, project_id: uuid::Uuid, input: AddProjectDocumentInput) -> FieldResult<ProjectDocument> {
        let state = ctx.data::<AppState>()?;
        ProjectService::add_document(state, project_id, input).await
    }

    async fn update_project_document(&self, ctx: &Context<'_>, id: uuid::Uuid, input: UpdateProjectDocumentInput) -> FieldResult<ProjectDocument> {
        let state = ctx.data::<AppState>()?;
        ProjectService::update_document(state, id, input).await
    }

    async fn delete_project_document(&self, ctx: &Context<'_>, id: uuid::Uuid) -> FieldResult<bool> {
        let state = ctx.data::<AppState>()?;
        ProjectService::delete_document(state, id).await
    }

    // ── Pin / Unpin ──
    async fn pin_project_document(&self, ctx: &Context<'_>, id: uuid::Uuid) -> FieldResult<ProjectDocument> {
        let state = ctx.data::<AppState>()?;
        ProjectService::pin_document(state, id).await
    }

    async fn unpin_project_document(&self, ctx: &Context<'_>, id: uuid::Uuid) -> FieldResult<ProjectDocument> {
        let state = ctx.data::<AppState>()?;
        ProjectService::unpin_document(state, id).await
    }

    // ── Share ──
    async fn share_project_document(&self, ctx: &Context<'_>, id: uuid::Uuid) -> FieldResult<ShareProjectDocumentResult> {
        let state = ctx.data::<AppState>()?;
        ProjectService::share_document(state, id).await
    }
}
