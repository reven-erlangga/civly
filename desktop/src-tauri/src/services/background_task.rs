use std::sync::{Arc, Mutex};

use crate::models::background_task::{
    BackgroundTask, TaskId, TaskKind, TaskSnapshot, TaskStatus, epoch_millis,
};

/// Thread-safe manager for background tasks.
///
/// Holds a list of tasks and notifies the frontend (+ tray) whenever the
/// set of active tasks changes.
#[derive(Clone)]
pub struct BackgroundTaskManager {
    inner: Arc<Mutex<Vec<BackgroundTask>>>,
}

impl BackgroundTaskManager {
    pub fn new() -> Self {
        Self {
            inner: Arc::new(Mutex::new(Vec::new())),
        }
    }

    // ── Registration ──────────────────────────────────────────────────────

    /// Register a new task in `Pending` state and return its id.
    pub fn start_task(&self, kind: TaskKind, label: String) -> TaskId {
        let mut task = BackgroundTask::new(kind, label);
        task.status = TaskStatus::Running;
        let id = task.id.clone();
        self.inner.lock().unwrap().push(task);
        id
    }

    /// Update progress (0.0–1.0) for a running task.
    pub fn set_progress(&self, id: &str, progress: f64) {
        let mut tasks = self.inner.lock().unwrap();
        if let Some(task) = tasks.iter_mut().find(|t| t.id == id) {
            task.progress = Some(progress.clamp(0.0, 1.0));
            task.updated_at = epoch_millis();
        }
    }

    /// Mark a task as completed.
    pub fn complete_task(&self, id: &str) {
        let mut tasks = self.inner.lock().unwrap();
        if let Some(task) = tasks.iter_mut().find(|t| t.id == id) {
            task.status = TaskStatus::Completed;
            task.progress = Some(1.0);
            task.updated_at = epoch_millis();
        }
    }

    /// Mark a task as failed.
    pub fn fail_task(&self, id: &str, _error: &str) {
        let mut tasks = self.inner.lock().unwrap();
        if let Some(task) = tasks.iter_mut().find(|t| t.id == id) {
            task.status = TaskStatus::Failed;
            task.updated_at = epoch_millis();
        }
    }

    /// Cancel a running/pending task.
    pub fn cancel_task(&self, id: &str) {
        let mut tasks = self.inner.lock().unwrap();
        if let Some(task) = tasks.iter_mut().find(|t| t.id == id) {
            task.status = TaskStatus::Cancelled;
            task.updated_at = epoch_millis();
        }
    }

    // ── Queries ───────────────────────────────────────────────────────────

    /// Number of tasks currently in Pending or Running state.
    #[allow(dead_code)]
    pub fn active_count(&self) -> usize {
        self.inner
            .lock()
            .unwrap()
            .iter()
            .filter(|t| matches!(t.status, TaskStatus::Pending | TaskStatus::Running))
            .count()
    }

    /// Are there any active tasks?
    #[allow(dead_code)]
    pub fn has_active(&self) -> bool {
        self.active_count() > 0
    }

    /// Snapshot for the frontend: all tasks.
    pub fn snapshot(&self) -> TaskSnapshot {
        let tasks = self.inner.lock().unwrap().clone();
        TaskSnapshot {
            active_count: tasks
                .iter()
                .filter(|t| matches!(t.status, TaskStatus::Pending | TaskStatus::Running))
                .count(),
            tasks,
        }
    }

    /// Trim completed/failed/cancelled tasks older than `max_age_millis`.
    /// Keeps at most `keep_last` finished tasks for the tray history menu.
    #[allow(dead_code)]
    pub fn cleanup(&self, max_age_millis: u64, keep_last: usize) {
        let mut tasks = self.inner.lock().unwrap();
        let now = epoch_millis();

        // Separate active vs finished
        let mut finished: Vec<_> = tasks
            .iter()
            .filter(|t| !matches!(t.status, TaskStatus::Pending | TaskStatus::Running))
            .cloned()
            .collect();
        let active: Vec<_> = tasks
            .iter()
            .filter(|t| matches!(t.status, TaskStatus::Pending | TaskStatus::Running))
            .cloned()
            .collect();

        // Sort finished by updated_at desc, keep only recent ones
        finished.sort_by(|a, b| b.updated_at.cmp(&a.updated_at));
        finished.retain(|t| now.saturating_sub(t.updated_at) < max_age_millis);
        finished.truncate(keep_last);

        tasks.clear();
        tasks.extend(active);
        tasks.extend(finished);
    }
}

impl Default for BackgroundTaskManager {
    fn default() -> Self {
        Self::new()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn start_and_complete_task() {
        let mgr = BackgroundTaskManager::new();
        let id = mgr.start_task(TaskKind::Sync, "Syncing data".into());
        assert_eq!(mgr.active_count(), 1);
        mgr.complete_task(&id);
        assert_eq!(mgr.active_count(), 0);
    }

    #[test]
    fn snapshot_includes_completed() {
        let mgr = BackgroundTaskManager::new();
        let id = mgr.start_task(TaskKind::Backup, "Backup".into());
        mgr.complete_task(&id);
        let snap = mgr.snapshot();
        assert_eq!(snap.tasks.len(), 1);
        assert_eq!(snap.tasks[0].status, TaskStatus::Completed);
        assert_eq!(snap.active_count, 0);
    }

    #[test]
    fn set_progress() {
        let mgr = BackgroundTaskManager::new();
        let id = mgr.start_task(TaskKind::Sync, "Sync".into());
        mgr.set_progress(&id, 0.5);
        let snap = mgr.snapshot();
        assert_eq!(snap.tasks[0].progress, Some(0.5));
    }
}
