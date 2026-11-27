use crate::error::CommandError;
use crate::models::procurement::{
    ClientInfo, ContactInfo, CreateProcurementPayload, OfficerInfo, Procurement,
    UpdateProcurementPayload,
};
use crate::repositories::local_db::LocalDb;

impl LocalDb {
    pub fn create_procurement(
        &self,
        input: &CreateProcurementPayload,
    ) -> Result<Procurement, CommandError> {
        let id = uuid::Uuid::new_v4().to_string();
        let code = format!("PROJ-{}", &id[..6].to_uppercase());
        let conn = self.conn.lock()?;
        
        conn.execute(
            "INSERT INTO procurements (
                id, name, code, description, budget, deadline, notes, status, priority,
                start_date, category, currency, location, progress,
                service_provider, client_id,
                client_name, officer_name, officer_title, officer_phone, officer_email, is_store
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21, 0)",
            rusqlite::params![
                id,
                input.name,
                code,
                input.description.as_deref().unwrap_or(""),
                input.budget,
                input.deadline.as_deref().unwrap_or(""),
                "",
                "Draft",
                input.priority.as_deref().unwrap_or("Medium"),
                input.start_date.as_deref().unwrap_or(""),
                input.category.as_deref().unwrap_or(""),
                input.currency.as_deref().unwrap_or(""),
                input.location.as_deref().unwrap_or(""),
                input.progress.unwrap_or(0.0),
                input.service_provider.as_deref().unwrap_or(""),
                input.client_id.as_deref().unwrap_or(""),
                "", // client_name placeholder or we can resolve it
                input.officer_name.as_deref().unwrap_or(""),
                input.officer_title.as_deref().unwrap_or(""),
                input.officer_phone.as_deref().unwrap_or(""),
                input.officer_email.as_deref().unwrap_or(""),
            ],
        )?;

        let officer = Some(OfficerInfo {
            name: input.officer_name.clone().unwrap_or_default(),
            title: input.officer_title.clone(),
            phone: input.officer_phone.clone().map(|val| ContactInfo { censored: val }),
            email: input.officer_email.clone().map(|val| ContactInfo { censored: val }),
        });

        Ok(Procurement {
            id,
            code,
            name: input.name.clone(),
            description: input.description.clone(),
            budget: input.budget,
            deadline: input.deadline.clone(),
            status: "Draft".to_string(),
            priority: input.priority.clone().unwrap_or_else(|| "Medium".to_string()),
            notes: None,
            service_provider: input.service_provider.clone(),
            client_id: input.client_id.clone(),
            procurement_type_id: None,
            procurement_form_id: None,
            start_date: input.start_date.clone(),
            category: input.category.clone(),
            currency: input.currency.clone(),
            location: input.location.clone(),
            progress: input.progress,
            officer,
            client: None,
            created_at: None,
            updated_at: None,
        })
    }

    pub fn list_procurements(&self) -> Result<Vec<Procurement>, CommandError> {
        let conn = self.conn.lock()?;
        let mut stmt = conn.prepare(
            "SELECT id, name, code, description, budget, deadline, notes, status, priority,
                    start_date, category, currency, location, progress,
                    service_provider, client_id, procurement_type_id, procurement_form_id,
                    client_name, officer_name, officer_title, officer_phone, officer_email,
                    is_store, created_at, updated_at FROM procurements ORDER BY created_at DESC"
        )?;
        let rows = stmt.query_map([], procurement_from_row)?;
        let mut list = Vec::new();
        for row in rows {
            list.push(row?);
        }
        Ok(list)
    }

    pub fn list_procurements_page(
        &self,
        limit: i64,
        offset: i64,
        search: &str,
        status: &str,
    ) -> Result<Vec<Procurement>, CommandError> {
        let conn = self.conn.lock()?;
        let mut stmt = conn.prepare(
            "SELECT id, name, code, description, budget, deadline, notes, status, priority,
                    start_date, category, currency, location, progress,
                    service_provider, client_id, procurement_type_id, procurement_form_id,
                    client_name, officer_name, officer_title, officer_phone, officer_email,
                    is_store, created_at, updated_at FROM procurements
             WHERE (?1 = '' OR name LIKE ?2 OR description LIKE ?2)
               AND (?3 = '' OR status = ?3)
             ORDER BY created_at DESC LIMIT ?4 OFFSET ?5",
        )?;
        let rows = stmt.query_map(
            rusqlite::params![
                search.trim(),
                format!("%{}%", search.trim()),
                status.trim(),
                limit,
                offset
            ],
            procurement_from_row,
        )?;
        let mut list = Vec::new();
        for row in rows {
            list.push(row?);
        }
        Ok(list)
    }

    pub fn count_procurements(
        &self,
        search: &str,
        status: &str,
    ) -> Result<i64, CommandError> {
        let conn = self.conn.lock()?;
        let count: i64 = conn.query_row(
            "SELECT COUNT(*) FROM procurements
             WHERE (?1 = '' OR name LIKE ?2 OR description LIKE ?2)
               AND (?3 = '' OR status = ?3)",
            rusqlite::params![
                search.trim(),
                format!("%{}%", search.trim()),
                status.trim()
            ],
            |row| row.get(0),
        )?;
        Ok(count)
    }

    pub fn search_procurements(
        &self,
        query: &str,
        limit: i64,
    ) -> Result<Vec<crate::models::procurement::ProcurementSummary>, CommandError> {
        let conn = self.conn.lock()?;
        let mut stmt = conn.prepare(
            "SELECT id, name, code, status FROM procurements
             WHERE name LIKE ?1 OR description LIKE ?1 OR service_provider LIKE ?1
                OR officer_name LIKE ?1 OR client_name LIKE ?1
             ORDER BY created_at DESC LIMIT ?2",
        )?;
        let rows = stmt.query_map(
            rusqlite::params![format!("%{}%", query.trim()), limit],
            |row| {
                Ok(crate::models::procurement::ProcurementSummary {
                    id: row.get(0)?,
                    name: row.get(1)?,
                    code: row.get(2)?,
                    status: row.get(3)?,
                })
            },
        )?;
        let mut list = Vec::new();
        for row in rows {
            list.push(row?);
        }
        Ok(list)
    }

    pub fn list_procurements_by_client(
        &self,
        company_id: &str,
        limit: i64,
    ) -> Result<Vec<crate::models::procurement::ProcurementSummary>, CommandError> {
        let conn = self.conn.lock()?;
        let mut stmt = conn.prepare(
            "SELECT id, name, code, status FROM procurements
             WHERE client_id = ?1
                OR client_name = (SELECT name FROM companies WHERE id = ?1)
             ORDER BY created_at DESC LIMIT ?2",
        )?;
        let rows = stmt.query_map(rusqlite::params![company_id, limit], |row| {
            Ok(crate::models::procurement::ProcurementSummary {
                id: row.get(0)?,
                name: row.get(1)?,
                code: row.get(2)?,
                status: row.get(3)?,
            })
        })?;
        let mut list = Vec::new();
        for row in rows {
            list.push(row?);
        }
        Ok(list)
    }

    /// Global totals for the stat cards (independent of list filters).
    pub fn procurement_stats(&self) -> Result<(i64, i64, i64), CommandError> {
        let conn = self.conn.lock()?;
        let (total, active, completed) = conn.query_row(
            "SELECT COUNT(*),
                    COALESCE(SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END), 0),
                    COALESCE(SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END), 0)
             FROM procurements",
            [],
            |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?)),
        )?;
        Ok((total, active, completed))
    }

    pub fn get_procurement(&self, id: &str) -> Result<Option<Procurement>, CommandError> {
        let conn = self.conn.lock()?;
        let mut stmt = conn.prepare(
            "SELECT id, name, code, description, budget, deadline, notes, status, priority,
                    start_date, category, currency, location, progress,
                    service_provider, client_id, procurement_type_id, procurement_form_id,
                    client_name, officer_name, officer_title, officer_phone, officer_email,
                    is_store, created_at, updated_at FROM procurements WHERE id = ?1"
        )?;

        let mut rows = stmt.query_map(rusqlite::params![id], |row| {
            let client_name: String = row.get(18)?;
            let client = if !client_name.is_empty() {
                Some(ClientInfo {
                    id: "".to_string(),
                    name: client_name,
                })
            } else {
                None
            };

            let o_name: String = row.get(19)?;
            let o_title: Option<String> = row.get(20)?;
            let o_phone: Option<String> = row.get(21)?;
            let o_email: Option<String> = row.get(22)?;
            let officer = if !o_name.is_empty() {
                Some(OfficerInfo {
                    name: o_name,
                    title: o_title,
                    phone: o_phone.map(|val| ContactInfo { censored: val }),
                    email: o_email.map(|val| ContactInfo { censored: val }),
                })
            } else {
                None
            };

            Ok(Procurement {
                id: row.get(0)?,
                name: row.get(1)?,
                code: row.get(2)?,
                description: row.get(3)?,
                budget: row.get(4)?,
                deadline: row.get(5)?,
                notes: row.get(6)?,
                status: row.get(7)?,
                priority: row.get(8)?,
                start_date: row.get(9)?,
                category: row.get(10)?,
                currency: row.get(11)?,
                location: row.get(12)?,
                progress: row.get(13)?,
                service_provider: row.get(14)?,
                client_id: row.get(15)?,
                procurement_type_id: row.get(16)?,
                procurement_form_id: row.get(17)?,
                officer,
                client,
                created_at: row.get(24)?,
                updated_at: row.get(25)?,
            })
        })?;

        Ok(rows.next().transpose()?)
    }

    pub fn update_procurement(
        &self,
        id: &str,
        input: &UpdateProcurementPayload,
    ) -> Result<(), CommandError> {
        let conn = self.conn.lock()?;
        conn.execute(
            "UPDATE procurements SET 
                name = COALESCE(?1, name), 
                description = COALESCE(?2, description), 
                budget = COALESCE(?3, budget), 
                deadline = COALESCE(?4, deadline), 
                priority = COALESCE(?5, priority), 
                status = COALESCE(?6, status), 
                start_date = COALESCE(?7, start_date), 
                category = COALESCE(?8, category), 
                currency = COALESCE(?9, currency), 
                location = COALESCE(?10, location), 
                progress = COALESCE(?11, progress), 
                service_provider = COALESCE(?12, service_provider), 
                officer_name = COALESCE(?13, officer_name), 
                officer_title = COALESCE(?14, officer_title), 
                officer_phone = COALESCE(?15, officer_phone), 
                officer_email = COALESCE(?16, officer_email), 
                notes = COALESCE(?17, notes),
                updated_at = datetime('now') 
             WHERE id = ?18",
            rusqlite::params![
                input.name,
                input.description,
                input.budget,
                input.deadline,
                input.priority,
                input.status,
                input.start_date,
                input.category,
                input.currency,
                input.location,
                input.progress,
                input.service_provider,
                input.officer_name,
                input.officer_title,
                input.officer_phone,
                input.officer_email,
                input.notes,
                id,
            ],
        )?;
        Ok(())
    }

    pub fn delete_procurement(&self, id: &str) -> Result<(), CommandError> {
        let conn = self.conn.lock()?;
        conn.execute("DELETE FROM procurements WHERE id = ?1", rusqlite::params![id])?;
        Ok(())
    }

    pub fn mark_procurement_stored(&self, id: &str) -> Result<(), CommandError> {
        let conn = self.conn.lock()?;
        conn.execute(
            "UPDATE procurements SET is_store = 1 WHERE id = ?1",
            rusqlite::params![id],
        )?;
        Ok(())
    }

    pub fn save_procurement_sync(&self, p: &Procurement) -> Result<(), CommandError> {
        let conn = self.conn.lock()?;
        upsert_procurement_sync(&conn, p)
    }

    /// Upsert many procurements in ONE transaction (remote sync path).
    pub fn save_procurements_sync(&self, procurements: &[Procurement]) -> Result<(), CommandError> {
        if procurements.is_empty() {
            return Ok(());
        }
        let conn = self.conn.lock()?;
        let tx = conn.unchecked_transaction()?;
        for procurement in procurements {
            upsert_procurement_sync(&tx, procurement)?;
        }
        tx.commit()?;
        Ok(())
    }
}

/// Insert/replace one procurement row.
fn upsert_procurement_sync(
    conn: &rusqlite::Connection,
    p: &Procurement,
) -> Result<(), CommandError> {
    let client_name = p.client.as_ref().map(|c| c.name.as_str()).unwrap_or("");
    let client_id = p
        .client_id
        .as_deref()
        .or_else(|| p.client.as_ref().map(|c| c.id.as_str()))
        .unwrap_or("");
    let o_name = p.officer.as_ref().map(|o| o.name.as_str()).unwrap_or("");
    let o_title = p.officer.as_ref().and_then(|o| o.title.as_deref()).unwrap_or("");
    let o_phone = p.officer.as_ref().and_then(|o| o.phone.as_ref()).map(|c| c.censored.as_str()).unwrap_or("");
    let o_email = p.officer.as_ref().and_then(|o| o.email.as_ref()).map(|c| c.censored.as_str()).unwrap_or("");

    conn.execute(
            "INSERT OR REPLACE INTO procurements (
                id, name, code, description, budget, deadline, notes, status, priority,
                start_date, category, currency, location, progress,
                service_provider, client_id, procurement_type_id, procurement_form_id,
                client_name, officer_name, officer_title, officer_phone, officer_email,
                is_store, created_at, updated_at
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21, ?22, ?23, 1, ?24, ?25)",
            rusqlite::params![
                p.id,
                p.name,
                p.code,
                p.description.as_deref().unwrap_or(""),
                p.budget,
                p.deadline.as_deref().unwrap_or(""),
                p.notes.as_deref().unwrap_or(""),
                p.status,
                p.priority,
                p.start_date.as_deref().unwrap_or(""),
                p.category.as_deref().unwrap_or(""),
                p.currency.as_deref().unwrap_or(""),
                p.location.as_deref().unwrap_or(""),
                p.progress.unwrap_or(0.0),
                p.service_provider.as_deref().unwrap_or(""),
                client_id,
                p.procurement_type_id.as_deref().unwrap_or(""),
                p.procurement_form_id.as_deref().unwrap_or(""),
                client_name,
                o_name,
                o_title,
                o_phone,
                o_email,
                p.created_at,
                p.updated_at,
            ],
        )?;
    Ok(())
}

fn procurement_from_row(row: &rusqlite::Row) -> rusqlite::Result<Procurement> {
    let client_name: String = row.get(18)?;
    let client = if !client_name.is_empty() {
        Some(ClientInfo {
            id: "".to_string(),
            name: client_name,
        })
    } else {
        None
    };

    let o_name: String = row.get(19)?;
    let o_title: Option<String> = row.get(20)?;
    let o_phone: Option<String> = row.get(21)?;
    let o_email: Option<String> = row.get(22)?;
    let officer = if !o_name.is_empty() {
        Some(OfficerInfo {
            name: o_name,
            title: o_title,
            phone: o_phone.map(|val| ContactInfo { censored: val }),
            email: o_email.map(|val| ContactInfo { censored: val }),
        })
    } else {
        None
    };

    Ok(Procurement {
        id: row.get(0)?,
        name: row.get(1)?,
        code: row.get(2)?,
        description: row.get(3)?,
        budget: row.get(4)?,
        deadline: row.get(5)?,
        notes: row.get(6)?,
        status: row.get(7)?,
        priority: row.get(8)?,
        start_date: row.get(9)?,
        category: row.get(10)?,
        currency: row.get(11)?,
        location: row.get(12)?,
        progress: row.get(13)?,
        service_provider: row.get(14)?,
        client_id: row.get(15)?,
        procurement_type_id: row.get(16)?,
        procurement_form_id: row.get(17)?,
        officer,
        client,
        created_at: row.get(24)?,
        updated_at: row.get(25)?,
    })
}
