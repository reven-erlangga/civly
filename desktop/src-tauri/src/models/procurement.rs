use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ContactInfo {
    pub censored: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct OfficerInfo {
    pub name: String,
    pub title: Option<String>,
    pub phone: Option<ContactInfo>,
    pub email: Option<ContactInfo>,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ClientInfo {
    pub id: String,
    pub name: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct Procurement {
    pub id: String,
    pub code: String,
    pub name: String,
    pub description: Option<String>,
    pub budget: f64,
    pub deadline: Option<String>,
    pub status: String,
    pub priority: String,
    pub notes: Option<String>,
    pub officer: Option<OfficerInfo>,
    pub client: Option<ClientInfo>,
    pub created_at: Option<String>,
    pub updated_at: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateProcurementPayload {
    pub name: String,
    pub description: Option<String>,
    pub budget: f64,
    pub deadline: Option<String>,
    pub priority: Option<String>,
    pub officer_name: Option<String>,
    pub officer_title: Option<String>,
    pub officer_phone: Option<String>,
    pub officer_email: Option<String>,
    pub client_id: Option<String>,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateProcurementPayload {
    pub name: Option<String>,
    pub description: Option<String>,
    pub budget: Option<f64>,
    pub deadline: Option<String>,
    pub priority: Option<String>,
    pub status: Option<String>,
    pub officer_name: Option<String>,
    pub officer_title: Option<String>,
    pub officer_phone: Option<String>,
    pub officer_email: Option<String>,
    pub notes: Option<String>,
}
