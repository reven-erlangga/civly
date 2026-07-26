use crate::entity::company;
use rocket::serde::{Deserialize, Serialize};

// ======================== COMPANIES ========================

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(crate = "rocket::serde")]
pub struct Company {
    pub id: uuid::Uuid,
    pub code: Option<String>,
    pub name: String,
    pub full_address: Option<String>,
    pub email_contact_id: Option<uuid::Uuid>,
    pub phone_contact_id: Option<uuid::Uuid>,
    pub fax_contact_id: Option<uuid::Uuid>,
    pub website: Option<String>,
    pub created_at: Option<chrono::DateTime<chrono::Utc>>,
    pub updated_at: Option<chrono::DateTime<chrono::Utc>>,
}

impl From<company::Model> for Company {
    fn from(m: company::Model) -> Self {
        Self {
            id: m.id,
            code: m.code,
            name: m.name,
            full_address: m.full_address,
            email_contact_id: m.email_contact_id,
            phone_contact_id: m.phone_contact_id,
            fax_contact_id: m.fax_contact_id,
            website: m.website,
            created_at: Some(m.created_at),
            updated_at: Some(m.updated_at),
        }
    }
}

#[async_graphql::Object]
impl Company {
    async fn id(&self) -> uuid::Uuid {
        self.id
    }
    async fn code(&self) -> Option<&str> {
        self.code.as_deref()
    }
    async fn name(&self) -> &str {
        &self.name
    }
    async fn full_address(&self) -> Option<&str> {
        self.full_address.as_deref()
    }
    async fn email_contact_id(&self) -> Option<uuid::Uuid> {
        self.email_contact_id
    }
    async fn phone_contact_id(&self) -> Option<uuid::Uuid> {
        self.phone_contact_id
    }
    async fn fax_contact_id(&self) -> Option<uuid::Uuid> {
        self.fax_contact_id
    }
    async fn website(&self) -> Option<&str> {
        self.website.as_deref()
    }
    async fn created_at(&self) -> Option<chrono::DateTime<chrono::Utc>> {
        self.created_at
    }
    async fn updated_at(&self) -> Option<chrono::DateTime<chrono::Utc>> {
        self.updated_at
    }

    // Resolve the actual Contact details!
    async fn email(
        &self,
        ctx: &async_graphql::Context<'_>,
    ) -> async_graphql::Result<Option<crate::features::contact::types::Contact>> {
        if let Some(id) = self.email_contact_id {
            let state = ctx.data::<crate::AppState>()?;
            use sea_orm::*;
            let model = crate::entity::contact::Entity::find_by_id(id)
                .one(&state.db)
                .await?;
            Ok(model.map(|m| crate::features::contact::types::Contact {
                id: m.id,
                censored: m.censored,
                encrypted: m.encrypted,
                r#type: crate::features::contact::types::ContactType::from_str(&m.r#type),
                created_at: Some(m.created_at),
            }))
        } else {
            Ok(None)
        }
    }

    async fn phone(
        &self,
        ctx: &async_graphql::Context<'_>,
    ) -> async_graphql::Result<Option<crate::features::contact::types::Contact>> {
        if let Some(id) = self.phone_contact_id {
            let state = ctx.data::<crate::AppState>()?;
            use sea_orm::*;
            let model = crate::entity::contact::Entity::find_by_id(id)
                .one(&state.db)
                .await?;
            Ok(model.map(|m| crate::features::contact::types::Contact {
                id: m.id,
                censored: m.censored,
                encrypted: m.encrypted,
                r#type: crate::features::contact::types::ContactType::from_str(&m.r#type),
                created_at: Some(m.created_at),
            }))
        } else {
            Ok(None)
        }
    }

    async fn fax(
        &self,
        ctx: &async_graphql::Context<'_>,
    ) -> async_graphql::Result<Option<crate::features::contact::types::Contact>> {
        if let Some(id) = self.fax_contact_id {
            let state = ctx.data::<crate::AppState>()?;
            use sea_orm::*;
            let model = crate::entity::contact::Entity::find_by_id(id)
                .one(&state.db)
                .await?;
            Ok(model.map(|m| crate::features::contact::types::Contact {
                id: m.id,
                censored: m.censored,
                encrypted: m.encrypted,
                r#type: crate::features::contact::types::ContactType::from_str(&m.r#type),
                created_at: Some(m.created_at),
            }))
        } else {
            Ok(None)
        }
    }
}

// ======================== INPUT DTOs ========================

#[derive(Deserialize, Debug, async_graphql::InputObject, Clone)]
#[serde(crate = "rocket::serde")]
pub struct CreateCompanyInput {
    pub code: Option<String>,
    pub name: String,
    pub full_address: Option<String>,
    pub email: Option<String>,
    pub phone: Option<String>,
    pub fax: Option<String>,
    pub website: Option<String>,
}

#[derive(Deserialize, Debug, async_graphql::InputObject, Clone)]
#[serde(crate = "rocket::serde")]
pub struct UpdateCompanyInput {
    pub code: Option<String>,
    pub name: Option<String>,
    pub full_address: Option<String>,
    pub email: Option<String>,
    pub phone: Option<String>,
    pub fax: Option<String>,
    pub website: Option<String>,
}
