use serde::{Deserialize, Serialize};

/// Unique identifier for a background task.
pub type TaskId = String;

/// High-level category of background work.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum TaskKind {
    /// Data synchronization with the backend (sync_online).
    Sync,
    /// Database backup or restore.
    Backup,
    /// File upload to ImageKit.
    Upload,
}

impl std::fmt::Display for TaskKind {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            TaskKind::Sync => write!(f, "Sync"),
            TaskKind::Backup => write!(f, "Backup"),
            TaskKind::Upload => write!(f, "Upload"),
        }
    }
}

/// Current lifecycle state of a background task.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum TaskStatus {
    /// Task is queued but not yet started.
    Pending,
    /// Task is actively running.
    Running,
    /// Task completed successfully.
    Completed,
    /// Task failed with an error message.
    Failed,
    /// Task was cancelled by the user.
    Cancelled,
}

impl std::fmt::Display for TaskStatus {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            TaskStatus::Pending => write!(f, "Pending"),
            TaskStatus::Running => write!(f, "Running"),
            TaskStatus::Completed => write!(f, "Completed"),
            TaskStatus::Failed => write!(f, "Failed"),
            TaskStatus::Cancelled => write!(f, "Cancelled"),
        }
    }
}

/// A single background task tracked by the manager.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BackgroundTask {
    /// Unique id (UUID).
    pub id: TaskId,
    /// Category (sync, backup, …).
    pub kind: TaskKind,
    /// Human-readable label shown in the tray menu (e.g. "Syncing companies…").
    pub label: String,
    /// Current status.
    pub status: TaskStatus,
    /// Optional progress 0.0–1.0 (None = indeterminate).
    pub progress: Option<f64>,
    /// When the task was created (epoch millis).
    pub created_at: u64,
    /// When the task last updated (epoch millis).
    pub updated_at: u64,
}

/// Payload sent to the frontend via `tray:tasks-changed` event.
#[derive(Debug, Clone, Serialize)]
pub struct TaskSnapshot {
    /// Number of tasks currently in Pending or Running state.
    pub active_count: usize,
    /// All tracked tasks (including completed/failed, for history).
    pub tasks: Vec<BackgroundTask>,
}

impl BackgroundTask {
    pub fn new(kind: TaskKind, label: String) -> Self {
        let now = epoch_millis();
        Self {
            id: uuid::Uuid::new_v4().to_string(),
            kind,
            label,
            status: TaskStatus::Pending,
            progress: None,
            created_at: now,
            updated_at: now,
        }
    }
}

pub fn epoch_millis() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as u64
}
