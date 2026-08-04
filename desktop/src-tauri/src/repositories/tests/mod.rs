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
    db.enqueue_sync("company", "create", r#"{"name":"Test"}"#).unwrap();
    db.enqueue_sync("procurement", "update", r#"{"id":"p1"}"#).unwrap();
    let items = db.drain_sync_queue().unwrap();
    assert_eq!(items.len(), 2);
    assert_eq!(items[0].entity_type, "company");
    assert_eq!(items[1].action, "update");
    let empty = db.drain_sync_queue().unwrap();
    assert!(empty.is_empty());
}

#[test]
fn test_pop_sync_queue() {
    let db = in_memory_db();
    db.enqueue_sync("company", "create", "{}").unwrap();
    let item = db.pop_sync_queue().unwrap();
    assert!(item.is_some());
    assert_eq!(item.unwrap().entity_type, "company");
    assert!(db.pop_sync_queue().unwrap().is_none());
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
fn test_enqueue_large_payload() {
    let db = in_memory_db();
    let large = "x".repeat(100_000);
    db.enqueue_sync("test", "bulk", &large).unwrap();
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
