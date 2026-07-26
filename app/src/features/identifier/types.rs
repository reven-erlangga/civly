use rocket::serde::{Serialize, Deserialize};

#[derive(Serialize, Deserialize, Copy, Clone, Debug, sqlx::Type, PartialEq, Eq, async_graphql::Enum)]
#[serde(crate = "rocket::serde")]
#[sqlx(type_name = "identifier_type", rename_all = "snake_case")]
pub enum IdentifierType {
    NationalIdentity,
    EmployeeIdentity,
}

#[derive(Serialize, Deserialize, Clone, Debug, sqlx::FromRow, async_graphql::SimpleObject)]
#[serde(crate = "rocket::serde")]
pub struct Identifier {
    pub id: uuid::Uuid,
    pub censored: Option<String>,
    pub encrypted: Option<String>,
    pub r#type: IdentifierType,
    pub created_at: Option<chrono::DateTime<chrono::Utc>>,
}
