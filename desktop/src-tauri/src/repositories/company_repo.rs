use std::collections::HashMap;

use crate::error::CommandError;
use crate::models::company::{
    Company, CompanyLocation, Contact, CreateCompanyPayload, CreateContactInput,
    CreateLocationInput, UpdateCompanyPayload,
};
use crate::repositories::local_db::LocalDb;

const COMPANY_COLUMNS: &str = "id, name, description, pic, status, logo, code, full_address, website, industry, city, country, tax_id, province, postal_code, legal_entity, founded_year, employees_count, is_store, created_at, updated_at";

fn company_from_row(row: &rusqlite::Row) -> rusqlite::Result<Company> {
    Ok(Company {
        id: row.get(0)?,
        name: row.get(1)?,
        description: row.get(2)?,
        pic: row.get(3)?,
        status: row.get(4)?,
        logo: row.get(5)?,
        code: row.get(6)?,
        full_address: row.get(7)?,
        website: row.get(8)?,
        industry: row.get(9)?,
        city: row.get(10)?,
        country: row.get(11)?,
        tax_id: row.get(12)?,
        province: row.get(13)?,
        postal_code: row.get(14)?,
        legal_entity: row.get(15)?,
        founded_year: row.get(16)?,
        employees_count: row.get(17)?,
        is_store: row.get::<_, i32>(18)? != 0,
        created_at: row.get(19)?,
        updated_at: row.get(20)?,
    })
}

fn like_pattern(search: &str) -> String {
    format!("%{}%", search.trim())
}

fn placeholders(len: usize) -> String {
    vec!["?"; len].join(",")
}

impl LocalDb {
    pub fn create_company(
        &self,
        input: &CreateCompanyPayload,
    ) -> Result<Company, CommandError> {
        let id = uuid::Uuid::new_v4().to_string();
        let conn = self.conn.lock()?;
        conn.execute(
            "INSERT INTO companies (id, name, description, pic, status, logo, code, full_address, website, industry, city, country, tax_id, province, postal_code, legal_entity, founded_year, employees_count, is_store) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, 0)",
            rusqlite::params![
                id,
                input.name,
                input.description.as_deref().unwrap_or(""),
                input.pic.as_deref().unwrap_or(""),
                input.status.as_deref().unwrap_or("active"),
                input.logo.as_deref().unwrap_or(""),
                input.code.as_deref().unwrap_or(""),
                input.full_address.as_deref().unwrap_or(""),
                input.website.as_deref().unwrap_or(""),
                input.industry.as_deref().unwrap_or(""),
                input.city.as_deref().unwrap_or(""),
                input.country.as_deref().unwrap_or(""),
                input.tax_id.as_deref().unwrap_or(""),
                input.province.as_deref().unwrap_or(""),
                input.postal_code.as_deref().unwrap_or(""),
                input.legal_entity.as_deref().unwrap_or(""),
                input.founded_year,
                input.employees_count,
            ],
        )?;
        Ok(Company {
            id,
            name: input.name.clone(),
            description: input.description.clone(),
            pic: input.pic.clone(),
            status: input.status.clone(),
            logo: input.logo.clone(),
            code: input.code.clone(),
            full_address: input.full_address.clone(),
            website: input.website.clone(),
            industry: input.industry.clone(),
            city: input.city.clone(),
            country: input.country.clone(),
            tax_id: input.tax_id.clone(),
            province: input.province.clone(),
            postal_code: input.postal_code.clone(),
            legal_entity: input.legal_entity.clone(),
            founded_year: input.founded_year,
            employees_count: input.employees_count,
            is_store: false,
            created_at: None,
            updated_at: None,
        })
    }

    pub fn list_companies(&self) -> Result<Vec<Company>, CommandError> {
        let conn = self.conn.lock()?;
        let mut stmt = conn.prepare(&format!(
            "SELECT {} FROM companies ORDER BY name",
            COMPANY_COLUMNS
        ))?;
        let rows = stmt.query_map([], company_from_row)?;
        let mut companies = Vec::new();
        for row in rows {
            companies.push(row?);
        }
        Ok(companies)
    }

    /// One page of companies, ordered by name, with an optional case-insensitive
    /// search over the fields shown in the list.
    pub fn list_companies_page(
        &self,
        limit: i64,
        offset: i64,
        search: &str,
    ) -> Result<Vec<Company>, CommandError> {
        let conn = self.conn.lock()?;
        let mut stmt = conn.prepare(&format!(
            "SELECT {} FROM companies
             WHERE (?1 = '' OR name LIKE ?2 OR code LIKE ?2 OR full_address LIKE ?2 OR city LIKE ?2)
             ORDER BY name LIMIT ?3 OFFSET ?4",
            COMPANY_COLUMNS
        ))?;
        let rows = stmt.query_map(
            rusqlite::params![search.trim(), like_pattern(search), limit, offset],
            company_from_row,
        )?;
        let mut companies = Vec::new();
        for row in rows {
            companies.push(row?);
        }
        Ok(companies)
    }

    pub fn list_company_summaries(
        &self,
        limit: i64,
    ) -> Result<Vec<crate::models::company::CompanySummary>, CommandError> {
        let conn = self.conn.lock()?;
        let mut stmt = conn.prepare(
            "SELECT id, name, code, status, logo FROM companies ORDER BY name LIMIT ?1",
        )?;
        let rows = stmt.query_map(rusqlite::params![limit], |row| {
            Ok(crate::models::company::CompanySummary {
                id: row.get(0)?,
                name: row.get(1)?,
                code: row.get(2)?,
                status: row.get(3)?,
                logo: row.get(4)?,
            })
        })?;
        let mut list = Vec::new();
        for row in rows {
            list.push(row?);
        }
        Ok(list)
    }

    pub fn search_companies(
        &self,
        query: &str,
        limit: i64,
    ) -> Result<Vec<crate::models::company::CompanySummary>, CommandError> {
        let conn = self.conn.lock()?;
        let mut stmt = conn.prepare(
            "SELECT c.id, c.name, c.code, c.status, c.logo FROM companies c
             WHERE c.name LIKE ?1 OR c.code LIKE ?1 OR c.pic LIKE ?1 OR c.city LIKE ?1
                OR EXISTS (
                    SELECT 1 FROM company_contacts cc
                    JOIN contacts ct ON ct.id = cc.contact_id
                    WHERE cc.company_id = c.id AND ct.value LIKE ?1
                )
             ORDER BY c.name LIMIT ?2",
        )?;
        let rows = stmt.query_map(rusqlite::params![like_pattern(query), limit], |row| {
            Ok(crate::models::company::CompanySummary {
                id: row.get(0)?,
                name: row.get(1)?,
                code: row.get(2)?,
                status: row.get(3)?,
                logo: row.get(4)?,
            })
        })?;
        let mut list = Vec::new();
        for row in rows {
            list.push(row?);
        }
        Ok(list)
    }

    pub fn count_companies(&self, search: &str) -> Result<i64, CommandError> {
        let conn = self.conn.lock()?;
        let count: i64 = conn.query_row(
            "SELECT COUNT(*) FROM companies
             WHERE (?1 = '' OR name LIKE ?2 OR code LIKE ?2 OR full_address LIKE ?2 OR city LIKE ?2)",
            rusqlite::params![search.trim(), like_pattern(search)],
            |row| row.get(0),
        )?;
        Ok(count)
    }

    pub fn get_company(&self, id: &str) -> Result<Option<Company>, CommandError> {
        let conn = self.conn.lock()?;
        let mut stmt = conn.prepare(&format!(
            "SELECT {} FROM companies WHERE id = ?1",
            COMPANY_COLUMNS
        ))?;
        let mut rows = stmt.query_map(rusqlite::params![id], company_from_row)?;
        Ok(rows.next().transpose()?)
    }

    pub fn update_company(
        &self,
        id: &str,
        input: &UpdateCompanyPayload,
    ) -> Result<(), CommandError> {
        let conn = self.conn.lock()?;
        conn.execute(
            "UPDATE companies SET name = COALESCE(?1, name), description = COALESCE(?2, description), pic = COALESCE(?3, pic), status = COALESCE(?4, status), logo = COALESCE(?5, logo), code = COALESCE(?6, code), full_address = COALESCE(?7, full_address), website = COALESCE(?8, website), industry = COALESCE(?9, industry), city = COALESCE(?10, city), country = COALESCE(?11, country), tax_id = COALESCE(?12, tax_id), province = COALESCE(?13, province), postal_code = COALESCE(?14, postal_code), legal_entity = COALESCE(?15, legal_entity), founded_year = COALESCE(?16, founded_year), employees_count = COALESCE(?17, employees_count), updated_at = datetime('now') WHERE id = ?18",
            rusqlite::params![
                input.name,
                input.description,
                input.pic,
                input.status,
                input.logo,
                input.code,
                input.full_address,
                input.website,
                input.industry,
                input.city,
                input.country,
                input.tax_id,
                input.province,
                input.postal_code,
                input.legal_entity,
                input.founded_year,
                input.employees_count,
                id,
            ],
        )?;
        Ok(())
    }

    pub fn delete_company(&self, id: &str) -> Result<(), CommandError> {
        let conn = self.conn.lock()?;
        conn.execute("DELETE FROM companies WHERE id = ?1", rusqlite::params![id])?;
        Ok(())
    }

    pub fn mark_company_stored(&self, id: &str) -> Result<(), CommandError> {
        let conn = self.conn.lock()?;
        conn.execute(
            "UPDATE companies SET is_store = 1 WHERE id = ?1",
            rusqlite::params![id],
        )?;
        Ok(())
    }

    // ---- Locations ---- //

    pub fn set_locations(
        &self,
        company_id: &str,
        locations: &[CreateLocationInput],
    ) -> Result<Vec<CompanyLocation>, CommandError> {
        let conn = self.conn.lock()?;
        conn.execute(
            "DELETE FROM company_locations WHERE company_id = ?1",
            rusqlite::params![company_id],
        )?;
        let mut created = Vec::new();
        for loc in locations {
            conn.execute(
                "INSERT INTO company_locations (company_id, country_code, state_province, city, postal_code, address_line1, address_line2) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
                rusqlite::params![
                    company_id,
                    loc.country_code.as_deref().unwrap_or(""),
                    loc.state_province.as_deref().unwrap_or(""),
                    loc.city.as_deref().unwrap_or(""),
                    loc.postal_code.as_deref().unwrap_or(""),
                    loc.address_line1.as_deref().unwrap_or(""),
                    loc.address_line2.as_deref().unwrap_or(""),
                ],
            )?;
            created.push(CompanyLocation {
                id: conn.last_insert_rowid(),
                company_id: company_id.to_string(),
                country_code: loc.country_code.clone(),
                state_province: loc.state_province.clone(),
                city: loc.city.clone(),
                postal_code: loc.postal_code.clone(),
                address_line1: loc.address_line1.clone(),
                address_line2: loc.address_line2.clone(),
            });
        }
        Ok(created)
    }

    pub fn get_locations(
        &self,
        company_id: &str,
    ) -> Result<Vec<CompanyLocation>, CommandError> {
        let conn = self.conn.lock()?;
        let mut stmt = conn.prepare(
            "SELECT id, company_id, country_code, state_province, city, postal_code, address_line1, address_line2 FROM company_locations WHERE company_id = ?1",
        )?;
        let rows = stmt.query_map(rusqlite::params![company_id], |row| {
            Ok(CompanyLocation {
                id: row.get(0)?,
                company_id: row.get(1)?,
                country_code: row.get(2)?,
                state_province: row.get(3)?,
                city: row.get(4)?,
                postal_code: row.get(5)?,
                address_line1: row.get(6)?,
                address_line2: row.get(7)?,
            })
        })?;
        let mut result = Vec::new();
        for row in rows {
            result.push(row?);
        }
        Ok(result)
    }

    // ---- Contacts ---- //

    pub fn set_contacts(
        &self,
        company_id: &str,
        contacts: &[CreateContactInput],
    ) -> Result<Vec<Contact>, CommandError> {
        let conn = self.conn.lock()?;
        conn.execute(
            "DELETE FROM company_contacts WHERE company_id = ?1",
            rusqlite::params![company_id],
        )?;
        let mut created = Vec::new();
        for c in contacts {
            conn.execute(
                "INSERT INTO contacts (type, value, encrypt, censored) VALUES (?1, ?2, ?3, ?4)",
                rusqlite::params![
                    c.contact_type,
                    c.value,
                    c.encrypt.unwrap_or(false) as i32,
                    c.censored.unwrap_or(false) as i32,
                ],
            )?;
            let contact_id = conn.last_insert_rowid();
            conn.execute(
                "INSERT INTO company_contacts (company_id, contact_id) VALUES (?1, ?2)",
                rusqlite::params![company_id, contact_id],
            )?;
            created.push(Contact {
                id: contact_id,
                contact_type: c.contact_type.clone(),
                value: c.value.clone(),
                encrypt: c.encrypt.unwrap_or(false),
                censored: c.censored.unwrap_or(false),
                created_at: None,
            });
        }
        Ok(created)
    }

    pub fn get_contacts(&self, company_id: &str) -> Result<Vec<Contact>, CommandError> {
        let conn = self.conn.lock()?;
        let mut stmt = conn.prepare(
            "SELECT c.id, c.type, c.value, c.encrypt, c.censored, c.created_at
             FROM contacts c
             JOIN company_contacts cc ON cc.contact_id = c.id
             WHERE cc.company_id = ?1",
        )?;
        let rows = stmt.query_map(rusqlite::params![company_id], |row| {
            Ok(Contact {
                id: row.get(0)?,
                contact_type: row.get(1)?,
                value: row.get(2)?,
                encrypt: row.get::<_, i32>(3)? != 0,
                censored: row.get::<_, i32>(4)? != 0,
                created_at: row.get(5)?,
            })
        })?;
        let mut result = Vec::new();
        for row in rows {
            result.push(row?);
        }
        Ok(result)
    }

    /// Batch variant of [`Self::get_locations`] — one query for a whole page.
    pub fn get_locations_for(
        &self,
        company_ids: &[String],
    ) -> Result<HashMap<String, Vec<CompanyLocation>>, CommandError> {
        let mut grouped: HashMap<String, Vec<CompanyLocation>> = HashMap::new();
        if company_ids.is_empty() {
            return Ok(grouped);
        }
        let conn = self.conn.lock()?;
        let sql = format!(
            "SELECT id, company_id, country_code, state_province, city, postal_code, address_line1, address_line2
             FROM company_locations WHERE company_id IN ({})",
            placeholders(company_ids.len())
        );
        let mut stmt = conn.prepare(&sql)?;
        let rows = stmt.query_map(
            rusqlite::params_from_iter(company_ids.iter().map(|id| id.as_str())),
            |row| {
                Ok(CompanyLocation {
                    id: row.get(0)?,
                    company_id: row.get(1)?,
                    country_code: row.get(2)?,
                    state_province: row.get(3)?,
                    city: row.get(4)?,
                    postal_code: row.get(5)?,
                    address_line1: row.get(6)?,
                    address_line2: row.get(7)?,
                })
            },
        )?;
        for row in rows {
            let location = row?;
            grouped
                .entry(location.company_id.clone())
                .or_default()
                .push(location);
        }
        Ok(grouped)
    }

    /// Batch variant of [`Self::get_contacts`] — one query for a whole page.
    pub fn get_contacts_for(
        &self,
        company_ids: &[String],
    ) -> Result<HashMap<String, Vec<Contact>>, CommandError> {
        let mut grouped: HashMap<String, Vec<Contact>> = HashMap::new();
        if company_ids.is_empty() {
            return Ok(grouped);
        }
        let conn = self.conn.lock()?;
        let sql = format!(
            "SELECT cc.company_id, c.id, c.type, c.value, c.encrypt, c.censored, c.created_at
             FROM contacts c
             JOIN company_contacts cc ON cc.contact_id = c.id
             WHERE cc.company_id IN ({})",
            placeholders(company_ids.len())
        );
        let mut stmt = conn.prepare(&sql)?;
        let rows = stmt.query_map(
            rusqlite::params_from_iter(company_ids.iter().map(|id| id.as_str())),
            |row| {
                Ok((
                    row.get::<_, String>(0)?,
                    Contact {
                        id: row.get(1)?,
                        contact_type: row.get(2)?,
                        value: row.get(3)?,
                        encrypt: row.get::<_, i32>(4)? != 0,
                        censored: row.get::<_, i32>(5)? != 0,
                        created_at: row.get(6)?,
                    },
                ))
            },
        )?;
        for row in rows {
            let (company_id, contact) = row?;
            grouped.entry(company_id).or_default().push(contact);
        }
        Ok(grouped)
    }

    pub fn save_company_sync(&self, c: &crate::models::company::CompanyFull) -> Result<(), CommandError> {
        let conn = self.conn.lock()?;
        upsert_company_sync(&conn, c)
    }

    /// Upsert many companies in ONE transaction. Remote sync uses this so a
    /// first sync costs 1 commit instead of one per company (previously N IPC
    /// calls x N implicit transactions).
    pub fn save_companies_sync(
        &self,
        companies: &[crate::models::company::CompanyFull],
    ) -> Result<(), CommandError> {
        if companies.is_empty() {
            return Ok(());
        }
        let conn = self.conn.lock()?;
        let tx = conn.unchecked_transaction()?;
        for company in companies {
            upsert_company_sync(&tx, company)?;
        }
        tx.commit()?;
        Ok(())
    }
}

/// Insert/replace one company plus its locations and contacts.
fn upsert_company_sync(
    conn: &rusqlite::Connection,
    c: &crate::models::company::CompanyFull,
) -> Result<(), CommandError> {
    conn.execute(
            "INSERT OR REPLACE INTO companies (id, name, description, pic, status, logo, code, full_address, website, industry, city, country, tax_id, province, postal_code, legal_entity, founded_year, employees_count, is_store, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, 1, ?19, ?20)",
            rusqlite::params![
                c.company.id,
                c.company.name,
                c.company.description.as_deref().unwrap_or(""),
                c.company.pic.as_deref().unwrap_or(""),
                c.company.status.as_deref().unwrap_or("active"),
                c.company.logo.as_deref().unwrap_or(""),
                c.company.code.as_deref().unwrap_or(""),
                c.company.full_address.as_deref().unwrap_or(""),
                c.company.website.as_deref().unwrap_or(""),
                c.company.industry.as_deref().unwrap_or(""),
                c.company.city.as_deref().unwrap_or(""),
                c.company.country.as_deref().unwrap_or(""),
                c.company.tax_id.as_deref().unwrap_or(""),
                c.company.province.as_deref().unwrap_or(""),
                c.company.postal_code.as_deref().unwrap_or(""),
                c.company.legal_entity.as_deref().unwrap_or(""),
                c.company.founded_year,
                c.company.employees_count,
                c.company.created_at,
                c.company.updated_at,
            ],
        )?;

        // Clear existing locations and contacts to insert sync values
        conn.execute(
            "DELETE FROM company_locations WHERE company_id = ?1",
            rusqlite::params![c.company.id],
        )?;
        for loc in &c.locations {
            conn.execute(
                "INSERT INTO company_locations (company_id, country_code, state_province, city, postal_code, address_line1, address_line2)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
                rusqlite::params![
                    c.company.id,
                    loc.country_code.as_deref().unwrap_or(""),
                    loc.state_province.as_deref().unwrap_or(""),
                    loc.city.as_deref().unwrap_or(""),
                    loc.postal_code.as_deref().unwrap_or(""),
                    loc.address_line1.as_deref().unwrap_or(""),
                    loc.address_line2.as_deref().unwrap_or(""),
                ],
            )?;
        }

        // We can clear contact mappings
        // First get contact IDs mapped to delete from contacts
        let mut stmt = conn.prepare("SELECT contact_id FROM company_contacts WHERE company_id = ?1")?;
        let contact_ids: Vec<i64> = stmt.query_map(rusqlite::params![c.company.id], |row| row.get(0))?
            .filter_map(|r| r.ok())
            .collect();

        conn.execute(
            "DELETE FROM company_contacts WHERE company_id = ?1",
            rusqlite::params![c.company.id],
        )?;
        for cid in contact_ids {
            let _ = conn.execute("DELETE FROM contacts WHERE id = ?1", rusqlite::params![cid]);
        }

        for con in &c.contacts {
            conn.execute(
                "INSERT INTO contacts (type, value, encrypt, censored) VALUES (?1, ?2, ?3, ?4)",
                rusqlite::params![
                    con.contact_type,
                    con.value,
                    con.encrypt as i32,
                    con.censored as i32,
                ],
            )?;
            let contact_id = conn.last_insert_rowid();
            conn.execute(
                "INSERT INTO company_contacts (company_id, contact_id) VALUES (?1, ?2)",
                rusqlite::params![c.company.id, contact_id],
            )?;
        }

    Ok(())
}
