use rocket::serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Copy, Clone, Debug, PartialEq, Eq, async_graphql::Enum)]
#[serde(crate = "rocket::serde")]
pub enum BackupStatus {
    Success,
    Failed,
    Restored,
}

impl BackupStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            BackupStatus::Success => "success",
            BackupStatus::Failed => "failed",
            BackupStatus::Restored => "restored",
        }
    }

    pub fn from_str(s: &str) -> Result<Self, String> {
        match s {
            "success" => Ok(BackupStatus::Success),
            "failed" => Ok(BackupStatus::Failed),
            "restored" => Ok(BackupStatus::Restored),
            _ => Err(format!("Invalid backup status: {}", s)),
        }
    }
}

#[derive(Serialize, Deserialize, Clone, Debug, async_graphql::SimpleObject)]
#[serde(crate = "rocket::serde")]
pub struct Backup {
    pub id: uuid::Uuid,
    pub filename: String,
    pub file_path: String,
    pub file_size: i64,
    pub status: BackupStatus,
    pub meta: serde_json::Value,
    pub remote_url: Option<String>,
    pub created_at: Option<chrono::DateTime<chrono::Utc>>,
    pub restored_at: Option<chrono::DateTime<chrono::Utc>>,
}

impl From<crate::entity::backup::Model> for Backup {
    fn from(m: crate::entity::backup::Model) -> Self {
        Self {
            id: m.id,
            filename: m.filename,
            file_path: m.file_path,
            file_size: m.file_size,
            status: BackupStatus::from_str(&m.status).unwrap_or(BackupStatus::Failed),
            meta: m.meta,
            remote_url: m.remote_url,
            created_at: m.created_at,
            restored_at: m.restored_at,
        }
    }
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct DbDump {
    pub contacts: Vec<serde_json::Value>,
    pub identifiers: Vec<serde_json::Value>,
    pub companies: Vec<serde_json::Value>,
    pub officers: Vec<serde_json::Value>,
    pub assets: Vec<serde_json::Value>,
    pub events: Vec<serde_json::Value>,
    pub documents: Vec<serde_json::Value>,
    pub activities: Vec<serde_json::Value>,
    pub procurements: Vec<serde_json::Value>,
    pub tickets: Vec<serde_json::Value>,
    pub license_keys: Vec<serde_json::Value>,
    pub banners: Vec<serde_json::Value>,
    pub banner_views: Vec<serde_json::Value>,
}
