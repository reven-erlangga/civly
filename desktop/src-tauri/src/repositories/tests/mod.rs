use crate::repositories::local_db::LocalDb;

fn in_memory_db() -> LocalDb {
    LocalDb::open(":memory:")
}

#[test]
fn test_open_in_memory() {
    let db = in_memory_db();
    let conn = db.conn.lock().unwrap();
    let count: i64 = conn
        .query_row("SELECT COUNT(*) FROM sqlite_master WHERE type='table'", [], |row| row.get(0))
        .unwrap();
    assert!(count >= 6, "should create all tables");
}

#[test]
fn test_enqueue_and_drain_sync() {
    let db = in_memory_db();
    db.enqueue_sync("company", "create", r#"{"name":"Test"}"#, None).unwrap();
    db.enqueue_sync("procurement", "update", r#"{"id":"p1"}"#, None).unwrap();
    let items = db.drain_sync_queue().unwrap();
    assert_eq!(items.len(), 2);
    assert_eq!(items[0].entity_type, "company");
    assert_eq!(items[1].action, "update");
    // FIFO by created_at + persisted UUID keys, distinct per mutation
    assert!(!items[0].idempotency_key.is_empty());
    assert_ne!(items[0].idempotency_key, items[1].idempotency_key);
    let empty = db.drain_sync_queue().unwrap();
    assert!(empty.is_empty());
}

#[test]
fn test_enqueue_idempotency_dedup() {
    // Test-Sync-4: same key resent -> no duplicate row
    let db = in_memory_db();
    db.enqueue_sync("company", "create", r#"{"id":"c1"}"#, Some("key-1")).unwrap();
    db.enqueue_sync("company", "create", r#"{"id":"c1"}"#, Some("key-1")).unwrap();
    let items = db.drain_sync_queue().unwrap();
    assert_eq!(items.len(), 1);
    assert_eq!(items[0].idempotency_key, "key-1");
}

#[test]
fn test_pop_sync_queue() {
    let db = in_memory_db();
    db.enqueue_sync("company", "create", "{}", None).unwrap();
    let item = db.pop_sync_queue().unwrap();
    assert!(item.is_some());
    assert_eq!(item.unwrap().entity_type, "company");
    // Safe pop marks `processing`: second pop skips it (no data loss on crash)
    assert!(db.pop_sync_queue().unwrap().is_none());
}

#[test]
fn test_failed_retry_and_startup_requeue() {
    let db = in_memory_db();
    db.enqueue_sync("event", "create", "{}", Some("k-evt")).unwrap();
    let item = db.pop_sync_queue().unwrap().unwrap();
    db.mark_sync_failed(item.id, "timeout").unwrap();
    // Failed item visible again for retry with same key
    let retry = db.pop_sync_queue().unwrap().unwrap();
    assert_eq!(retry.idempotency_key, "k-evt");
    assert_eq!(retry.retry_count, 1);
    // Crash while `processing` -> requeued as pending on startup (Test-Offline-2)
    db.requeue_processing_on_startup().unwrap();
    let again = db.pop_sync_queue().unwrap().unwrap();
    assert_eq!(again.idempotency_key, "k-evt");
    db.mark_sync_synced(again.id).unwrap();
    assert!(db.pop_sync_queue().unwrap().is_none());
}

#[test]
fn test_legacy_db_migration_backfills_columns() {
    // Simulate a pre-PRD database: old sync_queue without new columns + legacy row.
    let path = std::env::temp_dir().join(format!("civly-legacy-test-{}.db", std::process::id()));
    let _ = std::fs::remove_file(&path);
    {
        let conn = rusqlite::Connection::open(&path).unwrap();
        conn.execute_batch(
            "CREATE TABLE sync_queue (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                entity_type TEXT NOT NULL,
                action TEXT NOT NULL,
                payload TEXT NOT NULL,
                created_at TEXT DEFAULT (datetime('now'))
            );
            INSERT INTO sync_queue (entity_type, action, payload) VALUES ('company', 'create', '{}');",
        )
        .unwrap();
    }
    let path_str = path.to_string_lossy().to_string();
    let db = LocalDb::open(&path_str);
    // Legacy row survived with backfilled unique key, new enqueue works
    let items = db.drain_sync_queue().unwrap();
    assert_eq!(items.len(), 1);
    assert!(items[0].idempotency_key.starts_with("legacy-"));
    db.enqueue_sync("event", "create", "{}", None).unwrap();
    assert_eq!(db.drain_sync_queue().unwrap().len(), 1);
    // Entity tables gained standard sync columns
    let conn = db.conn.lock().unwrap();
    for table in ["companies", "procurements", "sticky_notes", "events"] {
        let cols: Vec<String> = conn
            .prepare(&format!("PRAGMA table_info({table})"))
            .unwrap()
            .query_map([], |row| row.get::<_, String>(1))
            .unwrap()
            .filter_map(|r| r.ok())
            .collect();
        assert!(cols.contains(&"sync_status".to_string()), "{table} missing sync_status");
        assert!(cols.contains(&"deleted_at".to_string()), "{table} missing deleted_at");
    }
    drop(conn);
    let _ = std::fs::remove_file(&path);
}

#[test]
fn test_preferences_crud() {
    let db = in_memory_db();
    db.set_preference("theme", "dark").unwrap();
    db.set_preference("lang", "id").unwrap();
    assert_eq!(db.get_preference("theme").unwrap(), Some("dark".to_string()));
    db.set_preference("theme", "light").unwrap();
    assert_eq!(db.get_preference("theme").unwrap(), Some("light".to_string()));
    assert!(db.get_preference("nonexistent").unwrap().is_none());
    let all = db.get_all_preferences().unwrap();
    assert_eq!(all.len(), 2);
}

#[test]
fn test_sync_history() {
    let db = in_memory_db();
    db.add_sync_history("company", "create", "{}", "success", None).unwrap();
    db.add_sync_history("procurement", "update", "{}", "failed", Some("timeout")).unwrap();
    let page1 = db.list_sync_history(1, 10).unwrap();
    assert_eq!(page1.total, 2);
    assert_eq!(page1.items.len(), 2);
    assert_eq!(page1.items[0].status, "failed");
    assert!(page1.items[0].error_message.is_some());
    let page2 = db.list_sync_history(2, 10).unwrap();
    assert_eq!(page2.items.len(), 0);
}

#[test]
fn test_preferences_empty_db() {
    let db = in_memory_db();
    assert!(db.get_all_preferences().unwrap().is_empty());
}

#[test]
fn test_preferences_by_prefix_skips_large_blobs() {
    let db = in_memory_db();
    db.set_preference("pref_language", "id").unwrap();
    db.set_preference("pref_font_size", "small").unwrap();
    db.set_preference("docs_others", r#"[{"name":"secret.pdf"}]"#).unwrap();
    let pref = db.get_preferences_by_prefix("pref_").unwrap();
    assert_eq!(pref.len(), 2);
    assert_eq!(pref.get("pref_language").map(String::as_str), Some("id"));
    assert!(!pref.contains_key("docs_others"));
}

#[test]
fn test_search_local_content_metadata_only() {
    let db = in_memory_db();
    db.set_preference(
        "docs_others",
        r#"[{"name":"Survey Jembatan.pdf","notes":"catatan lapangan"},{"name":"Foto.png"}]"#,
    )
    .unwrap();
    db.set_preference(
        "events_proj-1",
        r#"[{"id":"e1","title":"Rapat Koordinasi Jembatan","day":1,"month":12,"year":2026,"startTime":"09:00"}]"#,
    )
    .unwrap();
    db.set_preference("pref_language", "id").unwrap();

    let docs = db.search_local_content("jembatan", 5).unwrap();
    assert_eq!(docs.len(), 2);
    assert_eq!(docs[0].kind, "document");
    assert_eq!(docs[0].title, "Survey Jembatan.pdf");
    assert_eq!(docs[0].project_id, None);
    assert_eq!(docs[1].kind, "event");
    assert_eq!(docs[1].project_id.as_deref(), Some("proj-1"));

    let notes = db.search_local_content("lapangan", 5).unwrap();
    assert_eq!(notes.len(), 1);
    assert_eq!(notes[0].title, "Survey Jembatan.pdf");

    assert!(db.search_local_content("x", 5).unwrap().is_empty());
    let limited = db.search_local_content("jembatan", 1).unwrap();
    assert_eq!(limited.len(), 1);
}

#[test]
fn test_enqueue_large_payload() {
    let db = in_memory_db();
    let large = "x".repeat(100_000);
    db.enqueue_sync("test", "bulk", &large, None).unwrap();
    let items = db.drain_sync_queue().unwrap();
    assert_eq!(items.len(), 1);
    assert_eq!(items[0].payload.len(), 100_000);
}

#[test]
fn test_event_repo_crud() {
    use crate::models::event::CreateEventPayload;
    let db = in_memory_db();
    let input = CreateEventPayload {
        id: None,
        title: "Kickoff".into(),
        description: Some("desc".into()),
        event_date: "2026-08-15T09:00:00Z".into(),
        project_id: Some("proj-1".into()),
    };
    let e = db.save_event(&input).unwrap();
    assert!(!e.id.is_empty());
    assert_eq!(e.title, "Kickoff");

    // list by month (1-based) + year
    let list = db.list_events(8, 2026).unwrap();
    assert_eq!(list.len(), 1);
    assert_eq!(list[0].project_id.as_deref(), Some("proj-1"));

    // list wrong month -> empty
    assert!(db.list_events(9, 2026).unwrap().is_empty());

    // mark stored + delete
    db.mark_event_stored(&e.id).unwrap();
    db.delete_event(&e.id).unwrap();
    assert!(db.list_events(8, 2026).unwrap().is_empty());
}

#[test]
fn test_save_event_sync_marks_stored() {
    use crate::models::event::{CreateEventPayload, Event};
    let db = in_memory_db();
    let e = Event {
        id: "evt-sync-1".into(),
        title: "Synced".into(),
        description: None,
        event_date: "2026-08-15T09:00:00Z".into(),
        project_id: None,
        created_at: None,
    };
    db.save_event_sync(&e).unwrap();
    let list = db.list_events(0, 0).unwrap();
    assert_eq!(list.len(), 1);
    assert_eq!(list[0].id, "evt-sync-1");
    // Replace path in save_event keeps working with explicit id
    let input = CreateEventPayload { id: Some("evt-sync-1".into()), title: "X".into(), description: None, event_date: "2026-08-15T09:00:00Z".into(), project_id: None };
    db.save_event(&input).unwrap();
    assert_eq!(db.list_events(0, 0).unwrap().len(), 1);
}

#[test]
fn test_sticky_note_crud() {
    use crate::models::sticky_note::{CreateStickyNotePayload, StickyNote, UpdateStickyNotePayload};
    let db = in_memory_db();
    let fp = "fp-test";

    // Empty list
    assert!(db.list_sticky_notes(fp).unwrap().is_empty());

    // Create (client UUID + generated UUID paths)
    let created = db.create_sticky_note(&CreateStickyNotePayload {
        id: Some("note-1".into()),
        title: "Judul".into(),
        content: "Isi".into(),
        color: Some("yellow".into()),
    }, fp).unwrap();
    assert_eq!(created.id, "note-1");
    assert!(!created.is_store);
    let auto = db.create_sticky_note(&CreateStickyNotePayload {
        id: None, title: "Auto".into(), content: "x".into(), color: None,
    }, fp).unwrap();
    assert!(!auto.id.is_empty());

    // List scoped by fingerprint
    let notes = db.list_sticky_notes(fp).unwrap();
    assert_eq!(notes.len(), 2);
    assert!(db.list_sticky_notes("other-fp").unwrap().is_empty());

    // Update partial
    db.update_sticky_note("note-1", &UpdateStickyNotePayload {
        title: Some("Judul Baru".into()), content: None, color: None,
    }).unwrap();
    let notes = db.list_sticky_notes(fp).unwrap();
    let n1 = notes.iter().find(|n| n.id == "note-1").unwrap();
    assert_eq!(n1.title, "Judul Baru");
    assert_eq!(n1.content, "Isi");

    // Mark stored (sync ack path)
    db.mark_sticky_note_stored("note-1").unwrap();
    let n1 = db.list_sticky_notes(fp).unwrap().into_iter().find(|n| n.id == "note-1").unwrap();
    assert!(n1.is_store);

    // Sync save (server snapshotWins path, is_store = true)
    db.save_sticky_note_sync(&StickyNote {
        id: "note-remote".into(), pc_fingerprint: fp.into(),
        title: "R".into(), content: "c".into(), color: None,
        is_store: false, created_at: None, updated_at: None,
    }).unwrap();
    assert_eq!(db.list_sticky_notes(fp).unwrap().len(), 3);

    // Delete one + delete all
    db.delete_sticky_note(&auto.id).unwrap();
    assert_eq!(db.list_sticky_notes(fp).unwrap().len(), 2);
    db.delete_all_sticky_notes(fp).unwrap();
    assert!(db.list_sticky_notes(fp).unwrap().is_empty());
}
