use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Company {
    pub id: String,
    pub name: String,
    pub description: Option<String>,
    pub pic: Option<String>,
    pub status: Option<String>,
    pub logo: Option<String>,
    pub code: Option<String>,
    pub full_address: Option<String>,
    pub website: Option<String>,
    pub industry: Option<String>,
    pub city: Option<String>,
    pub country: Option<String>,
    pub tax_id: Option<String>,
    pub province: Option<String>,
    pub postal_code: Option<String>,
    pub legal_entity: Option<String>,
    pub founded_year: Option<i64>,
    pub employees_count: Option<i64>,
    #[serde(default)]
    pub is_store: bool,
    pub created_at: Option<String>,
    pub updated_at: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct CompanyLocation {
    pub id: i64,
    pub company_id: String,
    pub country_code: Option<String>,
    pub state_province: Option<String>,
    pub city: Option<String>,
    pub postal_code: Option<String>,
    pub address_line1: Option<String>,
    pub address_line2: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Contact {
    pub id: i64,
    #[serde(rename = "type")]
    pub contact_type: String,
    pub value: String,
    pub encrypt: bool,
    pub censored: bool,
    pub created_at: Option<String>,
}


// ---- Input types ---- //

#[derive(Debug, Deserialize)]
pub struct CreateCompanyPayload {
    pub name: String,
    pub description: Option<String>,
    pub pic: Option<String>,
    pub status: Option<String>,
    pub logo: Option<String>,
    pub code: Option<String>,
    pub full_address: Option<String>,
    pub website: Option<String>,
    pub industry: Option<String>,
    pub city: Option<String>,
    pub country: Option<String>,
    pub tax_id: Option<String>,
    pub province: Option<String>,
    pub postal_code: Option<String>,
    pub legal_entity: Option<String>,
    pub founded_year: Option<i64>,
    pub employees_count: Option<i64>,
    pub locations: Option<Vec<CreateLocationInput>>,
    pub contacts: Option<Vec<CreateContactInput>>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateCompanyPayload {
    pub name: Option<String>,
    pub description: Option<String>,
    pub pic: Option<String>,
    pub status: Option<String>,
    pub logo: Option<String>,
    pub code: Option<String>,
    pub full_address: Option<String>,
    pub website: Option<String>,
    pub industry: Option<String>,
    pub city: Option<String>,
    pub country: Option<String>,
    pub tax_id: Option<String>,
    pub province: Option<String>,
    pub postal_code: Option<String>,
    pub legal_entity: Option<String>,
    pub founded_year: Option<i64>,
    pub employees_count: Option<i64>,
    pub locations: Option<Vec<CreateLocationInput>>,
    pub contacts: Option<Vec<CreateContactInput>>,
}

#[derive(Debug, Deserialize)]
pub struct CreateLocationInput {
    pub country_code: Option<String>,
    pub state_province: Option<String>,
    pub city: Option<String>,
    pub postal_code: Option<String>,
    pub address_line1: Option<String>,
    pub address_line2: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CreateContactInput {
    #[serde(rename = "type")]
    pub contact_type: String,
    pub value: String,
    pub encrypt: Option<bool>,
    pub censored: Option<bool>,
}

// ---- Composite response ---- //

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct CompanyFull {
    pub company: Company,
    pub locations: Vec<CompanyLocation>,
    pub contacts: Vec<Contact>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CompanyPage {
    pub items: Vec<CompanyFull>,
    pub total: i64,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CompanySummary {
    pub id: String,
    pub name: String,
    pub code: Option<String>,
    pub status: Option<String>,
    pub logo: Option<String>,
}
