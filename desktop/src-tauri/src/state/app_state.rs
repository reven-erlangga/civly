use std::sync::Arc;

use crate::repositories::local_db::LocalDb;
use crate::services::company_service::CompanyService;
use crate::services::procurement_service::ProcurementService;
use crate::services::system_info::SystemInfoService;

pub struct AppState {
    pub system_info: SystemInfoService,
    pub company_service: CompanyService,
    pub procurement_service: ProcurementService,
    pub db: Arc<LocalDb>,
}

impl AppState {
    pub fn new(db_path: &str) -> Self {
        let db = LocalDb::open(db_path);
        let db_arc = Arc::new(db);
        Self {
            system_info: SystemInfoService::new(),
            company_service: CompanyService::new(db_arc.clone()),
            procurement_service: ProcurementService::new(db_arc.clone()),
            db: db_arc,
        }
    }
}
