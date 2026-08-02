use crate::state::app_state::AppState;

#[test]
fn test_app_state_opens_in_memory_db() {
    let state = AppState::new(":memory:");
    let details = state.system_info.get_computer_details();
    assert!(!details.computer_name.is_empty(), "computer_name should not be empty");
    assert!(!details.username.is_empty(), "username should not be empty");
    assert!(!details.os.is_empty(), "os should not be empty");
    assert!(!details.arch.is_empty(), "arch should not be empty");
}

#[test]
fn test_app_state_services_initialized() {
    let state = AppState::new(":memory:");
    let list = state.company_service.list().unwrap();
    assert!(list.is_empty(), "fresh DB should have no companies");

    let proc_list = state.procurement_service.list().unwrap();
    assert!(proc_list.is_empty(), "fresh DB should have no procurements");
}

#[test]
fn test_app_state_db_creates_tables() {
    let state = AppState::new(":memory:");
    let conn = state.db.conn.lock().unwrap();
    let count: i64 = conn
        .query_row(
            "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='companies'",
            [],
            |row| row.get(0),
        )
        .unwrap();
    assert_eq!(count, 1, "companies table should exist");

    let table_count: i64 = conn
        .query_row("SELECT COUNT(*) FROM sqlite_master WHERE type='table'", [], |row| row.get(0))
        .unwrap();
    assert!(table_count >= 5, "should have at least 5 tables");
}
