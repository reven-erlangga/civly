use std::sync::Arc;

use crate::error::CommandError;
use crate::models::company::{
    CompanyFull, CreateCompanyPayload, UpdateCompanyPayload,
};
use crate::repositories::local_db::LocalDb;

pub struct CompanyService {
    db: Arc<LocalDb>,
}

impl CompanyService {
    pub fn new(db: Arc<LocalDb>) -> Self {
        Self { db }
    }

    pub fn create(&self, input: CreateCompanyPayload) -> Result<CompanyFull, CommandError> {
        let company = self.db.create_company(&input)?;
        let locations = if let Some(ref locs) = input.locations {
            self.db.set_locations(&company.id, locs)?
        } else {
            Vec::new()
        };
        let contacts = if let Some(ref cons) = input.contacts {
            self.db.set_contacts(&company.id, cons)?
        } else {
            Vec::new()
        };
        Ok(CompanyFull {
            company,
            locations,
            contacts,
        })
    }

    pub fn list(&self) -> Result<Vec<CompanyFull>, CommandError> {
        let companies = self.db.list_companies()?;
        let mut result = Vec::new();
        for company in companies {
            let locations = self.db.get_locations(&company.id)?;
            let contacts = self.db.get_contacts(&company.id)?;
            result.push(CompanyFull {
                company,
                locations,
                contacts,
            });
        }
        Ok(result)
    }

    pub fn get(&self, id: &str) -> Result<Option<CompanyFull>, CommandError> {
        let company = match self.db.get_company(id)? {
            Some(c) => c,
            None => return Ok(None),
        };
        let locations = self.db.get_locations(id)?;
        let contacts = self.db.get_contacts(id)?;
        Ok(Some(CompanyFull {
            company,
            locations,
            contacts,
        }))
    }

    pub fn update(
        &self,
        id: &str,
        input: UpdateCompanyPayload,
    ) -> Result<(), CommandError> {
        self.db.update_company(id, &input)?;
        if let Some(ref locs) = input.locations {
            self.db.set_locations(id, locs)?;
        }
        if let Some(ref cons) = input.contacts {
            self.db.set_contacts(id, cons)?;
        }
        Ok(())
    }

    pub fn delete(&self, id: &str) -> Result<(), CommandError> {
        self.db.delete_company(id)
    }

    pub fn mark_stored(&self, id: &str) -> Result<(), CommandError> {
        self.db.mark_company_stored(id)
    }

    pub fn save_sync(&self, c: CompanyFull) -> Result<(), CommandError> {
        self.db.save_company_sync(&c)
    }
}
