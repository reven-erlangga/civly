use rocket::serde::{Deserialize, Serialize};

#[derive(
    Serialize, Deserialize, Copy, Clone, Debug, sqlx::Type, PartialEq, Eq, async_graphql::Enum,
)]
#[serde(crate = "rocket::serde")]
#[sqlx(type_name = "contact_type", rename_all = "lowercase")]
pub enum ContactType {
    Email,
    Phone,
    Fax,
}

impl ContactType {
    pub fn from_str(s: &str) -> Self {
        match s.to_lowercase().as_str() {
            "email" => ContactType::Email,
            "phone" => ContactType::Phone,
            "fax" => ContactType::Fax,
            _ => ContactType::Email,
        }
    }

    pub fn to_str(&self) -> &'static str {
        match self {
            ContactType::Email => "email",
            ContactType::Phone => "phone",
            ContactType::Fax => "fax",
        }
    }
}

impl From<crate::entity::enums::ContactTypeEnum> for ContactType {
    fn from(e: crate::entity::enums::ContactTypeEnum) -> Self {
        match e {
            crate::entity::enums::ContactTypeEnum::Email => ContactType::Email,
            crate::entity::enums::ContactTypeEnum::Phone => ContactType::Phone,
            crate::entity::enums::ContactTypeEnum::Fax => ContactType::Fax,
        }
    }
}

impl std::fmt::Display for ContactType {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}", self.to_str())
    }
}

#[derive(Serialize, Deserialize, Clone, Debug, sqlx::FromRow, async_graphql::SimpleObject)]
#[serde(crate = "rocket::serde")]
pub struct Contact {
    pub id: uuid::Uuid,
    pub censored: Option<String>,
    pub encrypted: Option<String>,
    pub r#type: ContactType,
    pub created_at: Option<chrono::DateTime<chrono::Utc>>,
}
