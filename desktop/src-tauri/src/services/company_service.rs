use std::sync::Arc;

use crate::error::CommandError;
use crate::models::company::{
    Company, CompanyFull, CompanyPage, CreateCompanyPayload, UpdateCompanyPayload,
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
        self.hydrate(companies)
    }

    pub fn list_page(
        &self,
        limit: u32,
        offset: u32,
        search: Option<String>,
    ) -> Result<CompanyPage, CommandError> {
        let search = search.unwrap_or_default();
        let total = self.db.count_companies(&search)?;
        let companies = self
            .db
            .list_companies_page(limit as i64, offset as i64, &search)?;
        Ok(CompanyPage {
            items: self.hydrate(companies)?,
            total,
        })
    }

    /// Attach locations and contacts with three queries total instead of the
    /// previous N+1 pattern (one query per company per relation).
    fn hydrate(&self, companies: Vec<Company>) -> Result<Vec<CompanyFull>, CommandError> {
        let ids: Vec<String> = companies.iter().map(|company| company.id.clone()).collect();
        let mut locations = self.db.get_locations_for(&ids)?;
        let mut contacts = self.db.get_contacts_for(&ids)?;
        Ok(companies
            .into_iter()
            .map(|company| CompanyFull {
                locations: locations.remove(&company.id).unwrap_or_default(),
                contacts: contacts.remove(&company.id).unwrap_or_default(),
                company,
            })
            .collect())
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
