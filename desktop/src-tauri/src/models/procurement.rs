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
    pub service_provider: Option<String>,
    pub client_id: Option<String>,
    pub procurement_type_id: Option<String>,
    pub procurement_form_id: Option<String>,
    pub start_date: Option<String>,
    pub category: Option<String>,
    pub currency: Option<String>,
    pub location: Option<String>,
    pub progress: Option<f64>,
    pub officer: Option<OfficerInfo>,
    pub client: Option<ClientInfo>,
    pub created_at: Option<String>,
    pub updated_at: Option<String>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProcurementSummary {
    pub id: String,
    pub name: String,
    pub code: String,
    pub status: String,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProcurementPage {
    pub items: Vec<Procurement>,
    pub total: i64,
    pub active_count: i64,
    pub completed_count: i64,
}

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateProcurementPayload {
    pub name: String,
    pub description: Option<String>,
    pub budget: f64,
    pub deadline: Option<String>,
    pub priority: Option<String>,
    pub start_date: Option<String>,
    pub category: Option<String>,
    pub currency: Option<String>,
    pub location: Option<String>,
    pub progress: Option<f64>,
    pub service_provider: Option<String>,
    pub client_id: Option<String>,
    pub officer_name: Option<String>,
    pub officer_title: Option<String>,
    pub officer_phone: Option<String>,
    pub officer_email: Option<String>,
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
    pub start_date: Option<String>,
    pub category: Option<String>,
    pub currency: Option<String>,
    pub location: Option<String>,
    pub progress: Option<f64>,
    pub service_provider: Option<String>,
    pub officer_name: Option<String>,
    pub officer_title: Option<String>,
    pub officer_phone: Option<String>,
    pub officer_email: Option<String>,
    pub notes: Option<String>,
}
