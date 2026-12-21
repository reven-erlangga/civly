use std::sync::Mutex;

use rusqlite::Connection;

use crate::error::CommandError;
use crate::models::sticky_note::{CreateStickyNotePayload, StickyNote, UpdateStickyNotePayload};
use crate::models::event::{Event, CreateEventPayload};
use crate::models::sync::SyncItem;

pub struct LocalDb {
    pub conn: Mutex<Connection>,
}

impl LocalDb {
    pub fn open(path: &str) -> Self {
        let conn = Connection::open(path).expect("Failed to open SQLite DB");
        // WAL keeps readers from blocking writers; NORMAL is durable enough for
        // a local cache and much faster than FULL; busy_timeout avoids spurious
        // SQLITE_BUSY because commands share one connection behind a mutex.
        let _: String = conn
            .query_row("PRAGMA journal_mode=WAL;", [], |row| row.get(0))
            .expect("Failed to enable SQLite WAL");
        let _ = conn.execute_batch(
            "PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=5000;",
        );
        let db = Self {
            conn: Mutex::new(conn),
        };
        db.run_migrations();
        db
    }

    fn run_migrations(&self) {
        let conn = self.conn.lock().unwrap();
        conn.execute_batch(
            "CREATE TABLE IF NOT EXISTS sync_queue (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                entity_type TEXT NOT NULL,
                action TEXT NOT NULL,
                payload TEXT NOT NULL,
                idempotency_key TEXT NOT NULL DEFAULT '',
                status TEXT NOT NULL DEFAULT 'pending',
                retry_count INTEGER NOT NULL DEFAULT 0,
                error_message TEXT DEFAULT NULL,
                created_at INTEGER NOT NULL DEFAULT (strftime('%s','now'))
            );

            CREATE TABLE IF NOT EXISTS companies (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                description TEXT DEFAULT '',
                pic TEXT DEFAULT '',
                status TEXT DEFAULT 'active',
                logo TEXT DEFAULT '',
                code TEXT DEFAULT '',
                full_address TEXT DEFAULT '',
                website TEXT DEFAULT '',
                industry TEXT DEFAULT '',
                city TEXT DEFAULT '',
                country TEXT DEFAULT '',
                tax_id TEXT DEFAULT '',
                province TEXT DEFAULT '',
                postal_code TEXT DEFAULT '',
                legal_entity TEXT DEFAULT '',
                founded_year INTEGER,
                employees_count INTEGER,
                is_store INTEGER DEFAULT 0,
                created_at TEXT DEFAULT (datetime('now')),
                updated_at TEXT DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS company_locations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
                country_code TEXT DEFAULT '',
                state_province TEXT DEFAULT '',
                city TEXT DEFAULT '',
                postal_code TEXT DEFAULT '',
                address_line1 TEXT DEFAULT '',
                address_line2 TEXT DEFAULT ''
            );

            CREATE TABLE IF NOT EXISTS contacts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                type TEXT NOT NULL,
                value TEXT NOT NULL,
                encrypt INTEGER DEFAULT 0,
                censored INTEGER DEFAULT 0,
                created_at TEXT DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS company_contacts (
                company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
                contact_id INTEGER NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
                PRIMARY KEY (company_id, contact_id)
            );

            CREATE TABLE IF NOT EXISTS preferences (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL,
                updated_at TEXT DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS procurements (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                code TEXT DEFAULT '',
                description TEXT DEFAULT '',
                budget REAL DEFAULT 0.0,
                deadline TEXT DEFAULT '',
                notes TEXT DEFAULT '',
                status TEXT DEFAULT 'Draft',
                priority TEXT DEFAULT 'Medium',
                start_date TEXT DEFAULT '',
                category TEXT DEFAULT '',
                currency TEXT DEFAULT '',
                location TEXT DEFAULT '',
                progress REAL DEFAULT 0,
                service_provider TEXT DEFAULT '',
                client_id TEXT DEFAULT '',
                procurement_type_id TEXT DEFAULT '',
                procurement_form_id TEXT DEFAULT '',
                client_name TEXT DEFAULT '',
                officer_name TEXT DEFAULT '',
                officer_title TEXT DEFAULT '',
                officer_phone TEXT DEFAULT '',
                officer_email TEXT DEFAULT '',
                is_store INTEGER DEFAULT 0,
                created_at TEXT DEFAULT (datetime('now')),
                updated_at TEXT DEFAULT (datetime('now'))
            );
            
            CREATE TABLE IF NOT EXISTS sync_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                entity_type TEXT NOT NULL,
                action TEXT NOT NULL,
                payload TEXT NOT NULL,
                status TEXT NOT NULL,
                error_message TEXT DEFAULT NULL,
                created_at TEXT DEFAULT (datetime('now'))
            );
            
            CREATE TABLE IF NOT EXISTS sticky_notes (
                id TEXT PRIMARY KEY,
                pc_fingerprint TEXT NOT NULL DEFAULT '',
                title TEXT NOT NULL DEFAULT '',
                content TEXT NOT NULL DEFAULT '',
                color TEXT DEFAULT '',
                is_store INTEGER DEFAULT 0,
                created_at TEXT DEFAULT (datetime('now')),
                updated_at TEXT DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS events (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL DEFAULT '',
                description TEXT DEFAULT '',
                event_date TEXT NOT NULL DEFAULT '',
                project_id TEXT DEFAULT '',
                is_store INTEGER DEFAULT 0,
                created_at TEXT DEFAULT (datetime('now'))
            );",
        )
                .expect("Migration failed");
        // ponytail: add is_store column for existing databases, ignore if already exists
        let _ = conn.execute_batch("ALTER TABLE companies ADD COLUMN is_store INTEGER DEFAULT 0;");
        // PRD Offline-First: backfill sync_queue columns on existing DBs
        let _ = conn.execute_batch("ALTER TABLE sync_queue ADD COLUMN idempotency_key TEXT NOT NULL DEFAULT '';");
        let _ = conn.execute_batch("ALTER TABLE sync_queue ADD COLUMN status TEXT NOT NULL DEFAULT 'pending';");
        let _ = conn.execute_batch("ALTER TABLE sync_queue ADD COLUMN retry_count INTEGER NOT NULL DEFAULT 0;");
        let _ = conn.execute_batch("ALTER TABLE sync_queue ADD COLUMN error_message TEXT DEFAULT NULL;");
        // Backfill missing idempotency keys for legacy rows (best-effort, unique)
        let _ = conn.execute_batch(
            "UPDATE sync_queue SET idempotency_key = 'legacy-' || id WHERE idempotency_key = '';",
        );
        let _ = conn.execute_batch(
            "CREATE UNIQUE INDEX IF NOT EXISTS idx_sync_queue_idempotency ON sync_queue(idempotency_key);",
        );
        // PRD Offline-First: standard sync columns on entity tables
        for table in ["companies", "procurements", "sticky_notes", "events"] {
            let _ = conn.execute_batch(&format!(
                "ALTER TABLE {table} ADD COLUMN sync_status TEXT NOT NULL DEFAULT 'pending';"
            ));
            let _ = conn.execute_batch(&format!(
                "ALTER TABLE {table} ADD COLUMN deleted_at INTEGER DEFAULT NULL;"
            ));
        }
        // Defensive migration: ensure all companies columns exist (older local DBs may lack them)
        let company_cols: &[&str] = &[
            "code TEXT DEFAULT ''",
            "full_address TEXT DEFAULT ''",
            "website TEXT DEFAULT ''",
            "industry TEXT DEFAULT ''",
            "city TEXT DEFAULT ''",
            "country TEXT DEFAULT ''",
            "tax_id TEXT DEFAULT ''",
            "province TEXT DEFAULT ''",
            "postal_code TEXT DEFAULT ''",
            "legal_entity TEXT DEFAULT ''",
            "founded_year INTEGER",
            "employees_count INTEGER",
        ];
        for col in company_cols {
            let _ = conn.execute_batch(&format!(
                "ALTER TABLE companies ADD COLUMN {};",
                col
            ));
        }
        // Defensive migration: ensure all procurements columns exist (older local DBs may lack them)
        let procurement_cols: &[&str] = &[
            "description TEXT DEFAULT ''",
            "budget REAL DEFAULT 0.0",
            "deadline TEXT DEFAULT ''",
            "notes TEXT DEFAULT ''",
            "status TEXT DEFAULT 'Draft'",
            "priority TEXT DEFAULT 'Medium'",
            "start_date TEXT DEFAULT ''",
            "category TEXT DEFAULT ''",
            "currency TEXT DEFAULT ''",
            "location TEXT DEFAULT ''",
            "progress REAL DEFAULT 0",
            "service_provider TEXT DEFAULT ''",
            "client_id TEXT DEFAULT ''",
            "procurement_type_id TEXT DEFAULT ''",
            "procurement_form_id TEXT DEFAULT ''",
            "client_name TEXT DEFAULT ''",
            "officer_name TEXT DEFAULT ''",
            "officer_title TEXT DEFAULT ''",
            "officer_phone TEXT DEFAULT ''",
            "officer_email TEXT DEFAULT ''",
            "is_store INTEGER DEFAULT 0",
            "created_at TEXT DEFAULT (datetime('now'))",
            "updated_at TEXT DEFAULT (datetime('now'))",
        ];
        for col in procurement_cols {
            let _ = conn.execute_batch(&format!(
                "ALTER TABLE procurements ADD COLUMN {};",
                col
            ));
        }
        // Read paths used by the UI lists / sync queue. `IF NOT EXISTS` keeps
        // this idempotent for existing databases.
        let _ = conn.execute_batch(
            "CREATE INDEX IF NOT EXISTS idx_companies_name ON companies(name);
             CREATE INDEX IF NOT EXISTS idx_sync_queue_status ON sync_queue(status, created_at);
             CREATE INDEX IF NOT EXISTS idx_sync_history_created ON sync_history(created_at);
             CREATE INDEX IF NOT EXISTS idx_sticky_notes_fingerprint ON sticky_notes(pc_fingerprint);
             CREATE INDEX IF NOT EXISTS idx_events_date ON events(event_date);",
        );
        // List filters and ordering used by the company/procurement pages.
        let _ = conn.execute_batch(
            "CREATE INDEX IF NOT EXISTS idx_companies_status ON companies(status);
             CREATE INDEX IF NOT EXISTS idx_companies_code ON companies(code);
             CREATE INDEX IF NOT EXISTS idx_procurements_status ON procurements(status);
             CREATE INDEX IF NOT EXISTS idx_procurements_name ON procurements(name);
             CREATE INDEX IF NOT EXISTS idx_procurements_client_id ON procurements(client_id);
             CREATE INDEX IF NOT EXISTS idx_procurements_created_at ON procurements(created_at DESC);
             CREATE INDEX IF NOT EXISTS idx_events_project_id ON events(project_id);",
        );
    }

    pub fn enqueue_sync(
        &self,
        entity_type: &str,
        action: &str,
        payload: &str,
        idempotency_key: Option<&str>,
    ) -> Result<String, CommandError> {
        let key = match idempotency_key {
            Some(k) if !k.is_empty() => k.to_string(),
            _ => uuid::Uuid::new_v4().to_string(),
        };
        let conn = self.conn.lock()?;
        conn.execute(
            "INSERT INTO sync_queue (entity_type, action, payload, idempotency_key, status, retry_count, created_at)
             VALUES (?1, ?2, ?3, ?4, 'pending', 0, strftime('%s','now'))
             ON CONFLICT(idempotency_key) DO NOTHING",
            rusqlite::params![entity_type, action, payload, key],
        )?;
        Ok(key)
    }

    fn sync_item_from_row(row: &rusqlite::Row) -> Result<SyncItem, rusqlite::Error> {
        // Tolerate legacy DBs where created_at is TEXT (datetime) instead of INTEGER epoch.
        let created_at: i64 = match row.get::<_, rusqlite::types::Value>(6)? {
            rusqlite::types::Value::Integer(v) => v,
            rusqlite::types::Value::Text(s) => s.parse::<i64>().unwrap_or(0),
            rusqlite::types::Value::Real(v) => v as i64,
            _ => 0,
        };
        Ok(SyncItem {
            id: row.get(0)?,
            entity_type: row.get(1)?,
            action: row.get(2)?,
            payload: row.get(3)?,
            idempotency_key: row.get(4)?,
            retry_count: row.get(5)?,
            created_at,
        })
    }

    pub fn drain_sync_queue(&self) -> Result<Vec<SyncItem>, CommandError> {
        let conn = self.conn.lock()?;
        let mut stmt = conn.prepare(
            "SELECT id, entity_type, action, payload, idempotency_key, retry_count, created_at FROM sync_queue ORDER BY created_at ASC, id ASC",
        )?;
        let items: Vec<SyncItem> = stmt
            .query_map([], Self::sync_item_from_row)?
            .filter_map(|r| r.ok())
            .collect();
        conn.execute("DELETE FROM sync_queue", [])?;
        Ok(items)
    }

    /// Pop next pending item FIFO and mark it `processing` (no data loss on crash).
    pub fn pop_sync_queue(&self) -> Result<Option<SyncItem>, CommandError> {
        let conn = self.conn.lock()?;
        let tx = conn.unchecked_transaction()?;
        let item = {
            let mut stmt = tx.prepare(
                "SELECT id, entity_type, action, payload, idempotency_key, retry_count, created_at FROM sync_queue WHERE status IN ('pending','failed') ORDER BY created_at ASC, id ASC LIMIT 1"
            )?;
            let item = stmt.query_row([], Self::sync_item_from_row).ok();
            if let Some(ref item) = item {
                tx.execute("UPDATE sync_queue SET status = 'processing' WHERE id = ?1", [item.id])?;
            }
            item
        };
        tx.commit()?;
        Ok(item)
    }

    pub fn mark_sync_synced(&self, id: i64) -> Result<(), CommandError> {
        let conn = self.conn.lock()?;
        conn.execute("DELETE FROM sync_queue WHERE id = ?1", [id])?;
        Ok(())
    }

    pub fn mark_sync_failed(&self, id: i64, error: &str) -> Result<(), CommandError> {
        let conn = self.conn.lock()?;
        conn.execute(
            "UPDATE sync_queue SET status = 'failed', retry_count = retry_count + 1, error_message = ?2 WHERE id = ?1",
            rusqlite::params![id, error],
        )?;
        Ok(())
    }

    pub fn requeue_processing_on_startup(&self) -> Result<(), CommandError> {
        let conn = self.conn.lock()?;
        conn.execute(
            "UPDATE sync_queue SET status = 'pending' WHERE status = 'processing'",
            [],
        )?;
        Ok(())
    }

    /// Drop the live SQLite handle (closing the file) before files are replaced
    /// during a restore. All access goes through the mutex, so swapping in an
    /// in-memory connection is enough to release the on-disk file lock.
    pub fn close_connection(&self) -> Result<(), CommandError> {
        let mut conn = self.conn.lock()?;
        let replacement = Connection::open_in_memory()?;
        *conn = replacement;
        Ok(())
    }

    /// Re-open the on-disk database after a restore so the app keeps working
    /// until it restarts (a restart is still required to reload all state).
    pub fn reopen_connection(&self, path: &str) -> Result<(), CommandError> {
        let conn = Connection::open(path)?;
        let _: String = conn.query_row("PRAGMA journal_mode=WAL;", [], |row| row.get(0))?;
        conn.execute_batch("PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=5000;")?;
        let mut guard = self.conn.lock()?;
        *guard = conn;
        Ok(())
    }

    pub fn set_preference(&self, key: &str, value: &str) -> Result<(), CommandError> {
        let conn = self.conn.lock()?;
        conn.execute(
            "INSERT INTO preferences (key, value, updated_at) VALUES (?1, ?2, datetime('now'))
             ON CONFLICT(key) DO UPDATE SET value = ?2, updated_at = datetime('now')",
            rusqlite::params![key, value],
        )?;
        Ok(())
    }

    pub fn get_preference(&self, key: &str) -> Result<Option<String>, CommandError> {
        let conn = self.conn.lock()?;
        let mut stmt = conn.prepare("SELECT value FROM preferences WHERE key = ?1")?;
        let mut rows = stmt.query_map(rusqlite::params![key], |row| row.get(0))?;
        Ok(rows.next().transpose()?)
    }

    pub fn get_all_preferences(&self) -> Result<std::collections::HashMap<String, String>, CommandError> {
        let conn = self.conn.lock()?;
        let mut stmt = conn.prepare("SELECT key, value FROM preferences")?;
        let rows = stmt.query_map([], |row| Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?)))?;
        let mut map = std::collections::HashMap::new();
        for row in rows {
            let (k, v) = row?;
            map.insert(k, v);
        }
        Ok(map)
    }

    /// Fetch only keys starting with `prefix` (e.g. `pref_`) so boot does not
    /// pull large document/event JSON blobs into JS memory.
    pub fn get_preferences_by_prefix(
        &self,
        prefix: &str,
    ) -> Result<std::collections::HashMap<String, String>, CommandError> {
        let conn = self.conn.lock()?;
        let mut stmt = conn.prepare(
            "SELECT key, value FROM preferences WHERE substr(key, 1, length(?1)) = ?1",
        )?;
        let rows = stmt.query_map(rusqlite::params![prefix], |row| {
            Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?))
        })?;
        let mut map = std::collections::HashMap::new();
        for row in rows {
            let (k, v) = row?;
            map.insert(k, v);
        }
        Ok(map)
    }

    /// Search document/event metadata stored under `docs_*`/`events_*`
    /// preference keys. Runs in Rust so base64 blobs never cross IPC.
    pub fn search_local_content(
        &self,
        query: &str,
        limit: u32,
    ) -> Result<Vec<LocalContentHit>, CommandError> {
        let needle = query.trim().to_lowercase();
        if needle.len() < 2 {
            return Ok(Vec::new());
        }
        let limit = limit.clamp(1, 20) as usize;
        let conn = self.conn.lock()?;
        let mut stmt = conn.prepare(
            "SELECT key, value FROM preferences WHERE key LIKE 'docs_%' OR key LIKE 'events_%'",
        )?;
        let rows: Vec<(String, String)> = stmt
            .query_map([], |row| Ok((row.get(0)?, row.get(1)?)))?
            .filter_map(|r| r.ok())
            .collect();

        let mut hits: Vec<LocalContentHit> = Vec::new();
        // Match the frontend ordering: documents first, then events.
        for (key, raw) in rows.iter().filter(|(k, _)| k.starts_with("docs_")) {
            if hits.len() >= limit {
                break;
            }
            let project_id = key.trim_start_matches("docs_");
            let Ok(serde_json::Value::Array(docs)) = serde_json::from_str::<serde_json::Value>(raw)
            else {
                continue;
            };
            for doc in docs {
                if hits.len() >= limit {
                    break;
                }
                let name = doc
                    .get("name")
                    .or_else(|| doc.get("documentName"))
                    .and_then(|v| v.as_str())
                    .unwrap_or("")
                    .trim()
                    .to_string();
                if name.is_empty() {
                    continue;
                }
                let notes = doc.get("notes").and_then(|v| v.as_str());
                if !name.to_lowercase().contains(&needle)
                    && !notes
                        .map(|n| n.to_lowercase().contains(&needle))
                        .unwrap_or(false)
                {
                    continue;
                }
                let subtitle = if let Some(n) = notes.filter(|n| !n.is_empty()) {
                    n.to_string()
                } else if project_id == "others" {
                    "Dokumen".to_string()
                } else {
                    "Dokumen pengadaan".to_string()
                };
                hits.push(LocalContentHit {
                    kind: "document".to_string(),
                    id: format!("{}::{}", project_id, name),
                    title: name,
                    subtitle,
                    project_id: if project_id == "others" {
                        None
                    } else {
                        Some(project_id.to_string())
                    },
                });
            }
        }
        for (key, raw) in rows.iter().filter(|(k, _)| k.starts_with("events_")) {
            if hits.len() >= limit {
                break;
            }
            let project_id = key.trim_start_matches("events_");
            let Ok(serde_json::Value::Array(events)) =
                serde_json::from_str::<serde_json::Value>(raw)
            else {
                continue;
            };
            for ev in events {
                if hits.len() >= limit {
                    break;
                }
                let title = ev
                    .get("title")
                    .and_then(|v| v.as_str())
                    .unwrap_or("")
                    .trim()
                    .to_string();
                if title.is_empty() {
                    continue;
                }
                let desc = ev.get("description").and_then(|v| v.as_str());
                let loc = ev.get("location").and_then(|v| v.as_str());
                let matches = |v: Option<&str>| {
                    v.map(|s| s.to_lowercase().contains(&needle))
                        .unwrap_or(false)
                };
                if !title.to_lowercase().contains(&needle)
                    && !matches(desc)
                    && !matches(loc)
                {
                    continue;
                }
                let date = ["day", "month", "year"]
                    .iter()
                    .filter_map(|f| ev.get(*f))
                    .filter(|v| !v.is_null() && v.as_str() != Some(""))
                    .map(|v| match v {
                        serde_json::Value::String(s) => s.clone(),
                        other => other.to_string(),
                    })
                    .collect::<Vec<_>>()
                    .join("/");
                let start = ev.get("startTime").and_then(|v| v.as_str()).unwrap_or("");
                let subtitle = [date.as_str(), start]
                    .into_iter()
                    .filter(|s| !s.is_empty())
                    .collect::<Vec<_>>()
                    .join(" ");
                let event_id = ev
                    .get("id")
                    .and_then(|v| v.as_str())
                    .unwrap_or(&title);
                hits.push(LocalContentHit {
                    kind: "event".to_string(),
                    id: format!("{}::{}", project_id, event_id),
                    title,
                    subtitle,
                    project_id: Some(project_id.to_string()),
                });
            }
        }
        Ok(hits)
    }

    // ---- Sticky Notes CRUD ---- //

    pub fn create_sticky_note(
        &self,
        input: &CreateStickyNotePayload,
        fingerprint: &str,
    ) -> Result<StickyNote, CommandError> {
        let id = input.id.clone().unwrap_or_else(|| uuid::Uuid::new_v4().to_string());
        let conn = self.conn.lock()?;
        conn.execute(
            "INSERT INTO sticky_notes (id, pc_fingerprint, title, content, color, is_store) VALUES (?1, ?2, ?3, ?4, ?5, 0)",
            rusqlite::params![
                id,
                fingerprint,
                input.title,
                input.content,
                input.color.as_deref().unwrap_or(""),
            ],
        )?;
        Ok(StickyNote {
            id,
            pc_fingerprint: fingerprint.to_string(),
            title: input.title.clone(),
            content: input.content.clone(),
            color: input.color.clone(),
            is_store: false,
            created_at: None,
            updated_at: None,
        })
    }

    pub fn list_sticky_notes(&self, fingerprint: &str) -> Result<Vec<StickyNote>, CommandError> {
        let conn = self.conn.lock()?;
        let mut stmt = conn.prepare(
            "SELECT id, pc_fingerprint, title, content, color, is_store, created_at, updated_at FROM sticky_notes WHERE pc_fingerprint = ?1 ORDER BY created_at DESC"
        )?;
        let rows = stmt.query_map(rusqlite::params![fingerprint], |row| {
            Ok(StickyNote {
                id: row.get(0)?,
                pc_fingerprint: row.get(1)?,
                title: row.get(2)?,
                content: row.get(3)?,
                color: row.get(4)?,
                is_store: row.get::<_, i32>(5)? != 0,
                created_at: row.get(6)?,
                updated_at: row.get(7)?,
            })
        })?;
        let mut notes = Vec::new();
        for row in rows {
            notes.push(row?);
        }
        Ok(notes)
    }

    pub fn update_sticky_note(
        &self,
        id: &str,
        input: &UpdateStickyNotePayload,
    ) -> Result<(), CommandError> {
        let conn = self.conn.lock()?;
        conn.execute(
            "UPDATE sticky_notes SET title = COALESCE(?1, title), content = COALESCE(?2, content), color = COALESCE(?3, color), updated_at = datetime('now') WHERE id = ?4",
            rusqlite::params![
                input.title,
                input.content,
                input.color,
                id,
            ],
        )?;
        Ok(())
    }

    pub fn delete_sticky_note(&self, id: &str) -> Result<(), CommandError> {
        let conn = self.conn.lock()?;
        conn.execute("DELETE FROM sticky_notes WHERE id = ?1", rusqlite::params![id])?;
        Ok(())
    }

    pub fn delete_all_sticky_notes(&self, fingerprint: &str) -> Result<(), CommandError> {
        let conn = self.conn.lock()?;
        conn.execute("DELETE FROM sticky_notes WHERE pc_fingerprint = ?1", rusqlite::params![fingerprint])?;
        Ok(())
    }

    pub fn mark_sticky_note_stored(&self, id: &str) -> Result<(), CommandError> {
        let conn = self.conn.lock()?;
        conn.execute(
            "UPDATE sticky_notes SET is_store = 1 WHERE id = ?1",
            rusqlite::params![id],
        )?;
        Ok(())
    }

    pub fn save_sticky_note_sync(&self, note: &StickyNote) -> Result<(), CommandError> {
        let conn = self.conn.lock()?;
        conn.execute(
            "INSERT OR REPLACE INTO sticky_notes (id, pc_fingerprint, title, content, color, is_store, created_at, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, 1, COALESCE(?6, datetime('now')), COALESCE(?7, datetime('now')))",
            rusqlite::params![
                note.id,
                note.pc_fingerprint,
                note.title,
                note.content,
                note.color.as_deref().unwrap_or(""),
                note.created_at,
                note.updated_at,
            ],
        )?;
        Ok(())
    }

    // ---- Events CRUD ---- //

    pub fn save_event(&self, input: &CreateEventPayload) -> Result<Event, CommandError> {
        let id = input.id.clone().unwrap_or_else(|| uuid::Uuid::new_v4().to_string());
        let conn = self.conn.lock()?;
        conn.execute(
            "INSERT OR REPLACE INTO events (id, title, description, event_date, project_id, is_store) VALUES (?1, ?2, ?3, ?4, ?5, 0)",
            rusqlite::params![
                id,
                input.title,
                input.description.as_deref().unwrap_or(""),
                input.event_date,
                input.project_id.as_deref().unwrap_or(""),
            ],
        )?;
        Ok(Event {
            id,
            title: input.title.clone(),
            description: input.description.clone(),
            event_date: input.event_date.clone(),
            project_id: input.project_id.clone(),
            created_at: None,
        })
    }

    pub fn save_event_sync(&self, e: &Event) -> Result<(), CommandError> {
        let conn = self.conn.lock()?;
        conn.execute(
            "INSERT OR REPLACE INTO events (id, title, description, event_date, project_id, is_store) VALUES (?1, ?2, ?3, ?4, ?5, 1)",
            rusqlite::params![
                e.id,
                e.title,
                e.description.as_deref().unwrap_or(""),
                e.event_date,
                e.project_id.as_deref().unwrap_or(""),
            ],
        )?;
        Ok(())
    }

    pub fn list_events(&self, month: i32, year: i32) -> Result<Vec<Event>, CommandError> {
        let conn = self.conn.lock()?;
        if month <= 0 || year <= 0 {
            let mut stmt = conn.prepare(
                "SELECT id, title, description, event_date, project_id, created_at FROM events ORDER BY event_date ASC"
            )?;
            let rows = stmt.query_map([], event_from_row)?;
            let mut list = Vec::new();
            for row in rows {
                list.push(row?);
            }
            return Ok(list);
        }
        let mut stmt = conn.prepare(
            "SELECT id, title, description, event_date, project_id, created_at FROM events
             WHERE CAST(strftime('%m', event_date) AS INTEGER) = ?1
               AND CAST(strftime('%Y', event_date) AS INTEGER) = ?2
             ORDER BY event_date ASC"
        )?;
        let rows = stmt.query_map(rusqlite::params![month, year], event_from_row)?;
        let mut list = Vec::new();
        for row in rows {
            list.push(row?);
        }
        Ok(list)
    }

    pub fn delete_event(&self, id: &str) -> Result<(), CommandError> {
        let conn = self.conn.lock()?;
        conn.execute("DELETE FROM events WHERE id = ?1", rusqlite::params![id])?;
        Ok(())
    }

    pub fn mark_event_stored(&self, id: &str) -> Result<(), CommandError> {
        let conn = self.conn.lock()?;
        conn.execute(
            "UPDATE events SET is_store = 1 WHERE id = ?1",
            rusqlite::params![id],
        )?;
        Ok(())
    }

    pub fn add_sync_history(
        &self,
        entity_type: &str,
        action: &str,
        payload: &str,
        status: &str,
        error_message: Option<&str>,
    ) -> Result<(), CommandError> {
        let conn = self.conn.lock()?;
        conn.execute(
            "INSERT INTO sync_history (entity_type, action, payload, status, error_message) VALUES (?1, ?2, ?3, ?4, ?5)",
            rusqlite::params![entity_type, action, payload, status, error_message],
        )?;
        Ok(())
    }

    pub fn list_sync_history(
        &self,
        page: u32,
        limit: u32,
    ) -> Result<SyncHistoryResponse, CommandError> {
        let conn = self.conn.lock()?;
        let offset = (page.saturating_sub(1)) * limit;

        let total: u32 = conn.query_row(
            "SELECT COUNT(*) FROM sync_history",
            [],
            |row| row.get(0),
        )?;

        let mut stmt = conn.prepare(
            "SELECT id, entity_type, action, payload, status, error_message, created_at 
             FROM sync_history 
             ORDER BY id DESC 
             LIMIT ?1 OFFSET ?2"
        )?;

        let items: Vec<SyncHistoryItem> = stmt
            .query_map(rusqlite::params![limit, offset], |row| {
                Ok(SyncHistoryItem {
                    id: row.get(0)?,
                    entity_type: row.get(1)?,
                    action: row.get(2)?,
                    payload: row.get(3)?,
                    status: row.get(4)?,
                    error_message: row.get(5)?,
                    created_at: row.get(6)?,
                })
            })?
            .filter_map(|r| r.ok())
            .collect();

        Ok(SyncHistoryResponse { items, total })
    }
}

fn event_from_row(row: &rusqlite::Row) -> Result<Event, rusqlite::Error> {
    let id: String = row.get(0)?;
    let title: String = row.get(1)?;
    let description: String = row.get(2)?;
    let event_date: String = row.get(3)?;
    let project_id: String = row.get(4)?;
    Ok(Event {
        id,
        title,
        description: if description.is_empty() { None } else { Some(description) },
        event_date,
        project_id: if project_id.is_empty() { None } else { Some(project_id) },
        created_at: row.get(5)?,
    })
}

#[derive(serde::Serialize)]
pub struct SyncHistoryItem {
    pub id: i64,
    pub entity_type: String,
    pub action: String,
    pub payload: String,
    pub status: String,
    pub error_message: Option<String>,
    pub created_at: String,
}

#[derive(serde::Serialize)]
pub struct SyncHistoryResponse {
    pub items: Vec<SyncHistoryItem>,
    pub total: u32,
}

#[derive(serde::Serialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct LocalContentHit {
    pub kind: String,
    pub id: String,
    pub title: String,
    pub subtitle: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub project_id: Option<String>,
}
