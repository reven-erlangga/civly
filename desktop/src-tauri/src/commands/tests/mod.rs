use std::sync::Arc;
use crate::repositories::local_db::LocalDb;
use crate::services::company_service::CompanyService;
use crate::services::procurement_service::ProcurementService;
use crate::models::company::{CreateCompanyPayload, CreateContactInput};
use crate::models::procurement::CreateProcurementPayload;

fn setup() -> (CompanyService, ProcurementService, Arc<LocalDb>) {
    let db = Arc::new(LocalDb::open(":memory:"));
    let cs = CompanyService::new(db.clone());
    let ps = ProcurementService::new(db.clone());
    (cs, ps, db)
}

#[test]
fn test_company_commands_work() {
    let (cs, _ps, _db) = setup();
    let input = CreateCompanyPayload {
        name: "Cmd Co".into(), description: None, pic: None,
        status: None, logo: None,
        code: None, full_address: None, website: None, industry: None,
        city: None, country: None, tax_id: None,
        province: None, postal_code: None, legal_entity: None,
        founded_year: None, employees_count: None,
        locations: None,
        contacts: Some(vec![CreateContactInput {
            contact_type: "email".into(), value: "cmd@test.com".into(),
            encrypt: None, censored: None,
        }]),
    };
    let result = cs.create(input).unwrap();
    assert_eq!(result.company.name, "Cmd Co");
    assert_eq!(result.contacts.len(), 1);

    // List
    let list = cs.list().unwrap();
    assert_eq!(list.len(), 1);

    // Get by id
    let fetched = cs.get(&result.company.id).unwrap().unwrap();
    assert_eq!(fetched.company.name, "Cmd Co");

    // Mark stored
    cs.mark_stored(&result.company.id).unwrap();

    // Save sync
    cs.save_sync(result.clone()).unwrap();
}

#[test]
fn test_procurement_commands_work() {
    let (_cs, ps, _db) = setup();
    let input = CreateProcurementPayload {
        name: "Cmd Project".into(), description: Some("desc".into()),
        budget: 100000.0, deadline: None, priority: Some("High".into()),
        start_date: None, category: None, currency: None, location: None, progress: None,
        service_provider: None, client_id: None,
        officer_name: Some("Budi".into()), officer_title: None,
        officer_phone: None, officer_email: None,
    };
    let p = ps.create(input).unwrap();
    assert_eq!(p.name, "Cmd Project");
    assert!(p.code.starts_with("PROJ-"));
    assert_eq!(p.budget, 100000.0);

    let list = ps.list().unwrap();
    assert_eq!(list.len(), 1);

    let fetched = ps.get(&p.id).unwrap().unwrap();
    assert_eq!(fetched.name, "Cmd Project");

    ps.mark_stored(&p.id).unwrap();
    ps.save_sync(p.clone()).unwrap();
}

#[test]
fn test_preference_commands_work() {
    let db = Arc::new(LocalDb::open(":memory:"));
    db.set_preference("theme", "dark").unwrap();
    db.set_preference("lang", "id").unwrap();
    assert_eq!(db.get_preference("theme").unwrap().unwrap(), "dark");
    assert_eq!(db.get_preference("lang").unwrap().unwrap(), "id");
    let all = db.get_all_preferences().unwrap();
    assert_eq!(all.len(), 2);
}

#[test]
fn test_sync_commands_work() {
    let db = Arc::new(LocalDb::open(":memory:"));
    db.enqueue_sync("company", "create", "{}", None).unwrap();
    db.enqueue_sync("procurement", "update", "{}", None).unwrap();

    let history = db.drain_sync_queue().unwrap();
    assert_eq!(history.len(), 2);

    db.add_sync_history("company", "sync", "{}", "success", None).unwrap();
    let hist = db.list_sync_history(1, 10).unwrap();
    assert_eq!(hist.items.len(), 1);
    assert_eq!(hist.total, 1);
}

#[test]
fn test_get_nonexistent_returns_none() {
    let (cs, ps, _db) = setup();
    assert!(cs.get("fake-id").unwrap().is_none());
    assert!(ps.get("fake-id").unwrap().is_none());
}
