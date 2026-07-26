use std::sync::Arc;

use crate::error::CommandError;
use crate::models::procurement::{
    CreateProcurementPayload, Procurement, UpdateProcurementPayload,
};
use crate::repositories::local_db::LocalDb;

pub struct ProcurementService {
    db: Arc<LocalDb>,
}

impl ProcurementService {
    pub fn new(db: Arc<LocalDb>) -> Self {
        Self { db }
    }

    pub fn create(&self, input: CreateProcurementPayload) -> Result<Procurement, CommandError> {
        self.db.create_procurement(&input)
    }

    pub fn list(&self) -> Result<Vec<Procurement>, CommandError> {
        self.db.list_procurements()
    }

    pub fn get(&self, id: &str) -> Result<Option<Procurement>, CommandError> {
        self.db.get_procurement(id)
    }

    pub fn update(
        &self,
        id: &str,
        input: UpdateProcurementPayload,
    ) -> Result<(), CommandError> {
        self.db.update_procurement(id, &input)
    }

    pub fn delete(&self, id: &str) -> Result<(), CommandError> {
        self.db.delete_procurement(id)
    }

    pub fn mark_stored(&self, id: &str) -> Result<(), CommandError> {
        self.db.mark_procurement_stored(id)
    }

    pub fn save_sync(&self, p: Procurement) -> Result<(), CommandError> {
        self.db.save_procurement_sync(&p)
    }
}
