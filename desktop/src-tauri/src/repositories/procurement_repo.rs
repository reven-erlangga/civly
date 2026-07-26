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
                client_name, officer_name, officer_title, officer_phone, officer_email, is_store
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, 0)",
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
                    client_name, officer_name, officer_title, officer_phone, officer_email,
                    is_store, created_at, updated_at FROM procurements ORDER BY created_at DESC"
        )?;
        
        let rows = stmt.query_map([], |row| {
            let client_name: String = row.get(9)?;
            let client = if !client_name.is_empty() {
                Some(ClientInfo {
                    id: "".to_string(),
                    name: client_name,
                })
            } else {
                None
            };

            let o_name: String = row.get(10)?;
            let o_title: Option<String> = row.get(11)?;
            let o_phone: Option<String> = row.get(12)?;
            let o_email: Option<String> = row.get(13)?;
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
                officer,
                client,
                created_at: row.get(15)?,
                updated_at: row.get(16)?,
            })
        })?;

        let mut list = Vec::new();
        for row in rows {
            list.push(row?);
        }
        Ok(list)
    }

    pub fn get_procurement(&self, id: &str) -> Result<Option<Procurement>, CommandError> {
        let conn = self.conn.lock()?;
        let mut stmt = conn.prepare(
            "SELECT id, name, code, description, budget, deadline, notes, status, priority,
                    client_name, officer_name, officer_title, officer_phone, officer_email,
                    is_store, created_at, updated_at FROM procurements WHERE id = ?1"
        )?;

        let mut rows = stmt.query_map(rusqlite::params![id], |row| {
            let client_name: String = row.get(9)?;
            let client = if !client_name.is_empty() {
                Some(ClientInfo {
                    id: "".to_string(),
                    name: client_name,
                })
            } else {
                None
            };

            let o_name: String = row.get(10)?;
            let o_title: Option<String> = row.get(11)?;
            let o_phone: Option<String> = row.get(12)?;
            let o_email: Option<String> = row.get(13)?;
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
                officer,
                client,
                created_at: row.get(15)?,
                updated_at: row.get(16)?,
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
                officer_name = COALESCE(?7, officer_name), 
                officer_title = COALESCE(?8, officer_title), 
                officer_phone = COALESCE(?9, officer_phone), 
                officer_email = COALESCE(?10, officer_email), 
                notes = COALESCE(?11, notes),
                updated_at = datetime('now') 
             WHERE id = ?12",
            rusqlite::params![
                input.name,
                input.description,
                input.budget,
                input.deadline,
                input.priority,
                input.status,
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
        
        let client_name = p.client.as_ref().map(|c| c.name.as_str()).unwrap_or("");
        let o_name = p.officer.as_ref().map(|o| o.name.as_str()).unwrap_or("");
        let o_title = p.officer.as_ref().and_then(|o| o.title.as_deref()).unwrap_or("");
        let o_phone = p.officer.as_ref().and_then(|o| o.phone.as_ref()).map(|c| c.censored.as_str()).unwrap_or("");
        let o_email = p.officer.as_ref().and_then(|o| o.email.as_ref()).map(|c| c.censored.as_str()).unwrap_or("");

        conn.execute(
            "INSERT OR REPLACE INTO procurements (
                id, name, code, description, budget, deadline, notes, status, priority,
                client_name, officer_name, officer_title, officer_phone, officer_email,
                is_store, created_at, updated_at
            ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, 1, ?15, ?16)",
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
}
