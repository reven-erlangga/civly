use std::sync::{Arc, RwLock};

use crate::models::system::HardwareProfile;
use crate::repositories::local_db::LocalDb;
use crate::services::background_task::BackgroundTaskManager;
use crate::services::company_service::CompanyService;
use crate::services::procurement_service::ProcurementService;
use crate::services::system_info::SystemInfoService;

pub struct AppState {
    pub system_info: SystemInfoService,
    pub company_service: CompanyService,
    pub procurement_service: ProcurementService,
    pub db: Arc<LocalDb>,
    pub task_manager: BackgroundTaskManager,
    pub hardware_profile: RwLock<HardwareProfile>,
}

impl AppState {
    pub fn new(db_path: &str) -> Self {
        let db = LocalDb::open(db_path);
        let db_arc = Arc::new(db);
        let system_info = SystemInfoService::new();
        let hardware_profile = system_info.hardware_profile(None);
        Self {
            system_info,
            company_service: CompanyService::new(db_arc.clone()),
            procurement_service: ProcurementService::new(db_arc.clone()),
            db: db_arc,
            task_manager: BackgroundTaskManager::new(),
            hardware_profile: RwLock::new(hardware_profile),
        }
    }

    /// Recompute the effective hardware profile using the persisted
    /// `pref_perf_tier` override (read before the main window is created).
    pub fn refresh_hardware_profile(&self) -> HardwareProfile {
        let override_pref = self
            .db
            .get_preference("pref_perf_tier")
            .ok()
            .flatten();
        let profile = self
            .system_info
            .hardware_profile(override_pref.as_deref());
        if let Ok(mut guard) = self.hardware_profile.write() {
            *guard = profile.clone();
        }
        profile
    }

    pub fn current_hardware_profile(&self) -> HardwareProfile {
        self.hardware_profile
            .read()
            .map(|guard| guard.clone())
            .unwrap_or_else(|_| self.system_info.hardware_profile(None))
    }
}
