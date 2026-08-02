use std::sync::Arc;
use crate::repositories::local_db::LocalDb;
use crate::services::company_service::CompanyService;
use crate::services::procurement_service::ProcurementService;
use crate::models::company::{CreateCompanyPayload, CreateContactInput, UpdateCompanyPayload};
use crate::models::procurement::{CreateProcurementPayload, UpdateProcurementPayload};

    fn setup() -> (CompanyService, ProcurementService, Arc<LocalDb>) {
        let db = Arc::new(LocalDb::open(":memory:"));
        let cs = CompanyService::new(db.clone());
        let ps = ProcurementService::new(db.clone());
        (cs, ps, db)
    }

    #[test]
    fn test_company_service_create_and_list() {
        let (cs, _ps, _db) = setup();
        let input = CreateCompanyPayload {
            name: "Test Corp".into(),
            description: Some("A test".into()),
            pic: None,
            status: None,
            logo: None,
            locations: None,
            contacts: None,
        };
        let result = cs.create(input).unwrap();
        assert_eq!(result.company.name, "Test Corp");
        assert!(!result.company.id.is_empty());
        assert!(result.locations.is_empty());
        assert!(result.contacts.is_empty());

        let list = cs.list().unwrap();
        assert_eq!(list.len(), 1);
        assert_eq!(list[0].company.name, "Test Corp");
    }

    #[test]
    fn test_company_service_get_update_delete() {
        let (cs, _ps, _db) = setup();
        let input = CreateCompanyPayload {
            name: "Target Co".into(),
            description: None,
            pic: None,
            status: None,
            logo: None,
            locations: None,
            contacts: None,
        };
        let created = cs.create(input).unwrap();
        let id = created.company.id.clone();

        // Get
        let found = cs.get(&id).unwrap();
        assert!(found.is_some());
        assert_eq!(found.as_ref().unwrap().company.name, "Target Co");

        // Update
        cs.update(&id, UpdateCompanyPayload {
            name: Some("Updated Co".into()),
            description: Some("Updated desc".into()),
            pic: None,
            status: None,
            logo: None,
            locations: None,
            contacts: None,
        }).unwrap();

        let updated = cs.get(&id).unwrap().unwrap();
        assert_eq!(updated.company.name, "Updated Co");

        // Delete
        cs.delete(&id).unwrap();
        let gone = cs.get(&id).unwrap();
        assert!(gone.is_none());
        let list = cs.list().unwrap();
        assert!(list.is_empty());
    }

    #[test]
    fn test_company_service_with_contacts() {
        let (cs, _ps, _db) = setup();
        let input = CreateCompanyPayload {
            name: "Contact Co".into(),
            description: None,
            pic: None,
            status: None,
            logo: None,
            locations: None,
            contacts: Some(vec![
                CreateContactInput {
                    contact_type: "email".into(),
                    value: "a@b.com".into(),
                    encrypt: Some(true),
                    censored: None,
                },
                CreateContactInput {
                    contact_type: "phone".into(),
                    value: "+62123".into(),
                    encrypt: None,
                    censored: None,
                },
            ]),
        };
        let result = cs.create(input).unwrap();
        assert_eq!(result.contacts.len(), 2);
        assert_eq!(result.contacts[0].contact_type, "email");
        assert!(result.contacts[0].encrypt);
    }

    #[test]
    fn test_procurement_service_create_and_list() {
        let (_cs, ps, _db) = setup();
        let input = CreateProcurementPayload {
            name: "Project Alpha".into(),
            description: Some("desc".into()),
            budget: 50000.0,
            deadline: Some("2026-12-31".into()),
            priority: Some("High".into()),
            officer_name: Some("Budi".into()),
            officer_title: Some("Manager".into()),
            officer_phone: Some("+62811".into()),
            officer_email: Some("budi@test.com".into()),
            client_id: None,
        };
        let p = ps.create(input).unwrap();
        assert_eq!(p.name, "Project Alpha");
        assert!(p.code.starts_with("PROJ-"));
        assert_eq!(p.budget, 50000.0);
        assert_eq!(p.status, "Draft");
        assert_eq!(p.priority, "High");
        assert!(p.officer.is_some());
        assert_eq!(p.officer.as_ref().unwrap().name, "Budi");

        let list = ps.list().unwrap();
        assert_eq!(list.len(), 1);
    }

    #[test]
    fn test_procurement_service_update_and_delete() {
        let (_cs, ps, _db) = setup();
        let input = CreateProcurementPayload {
            name: "Project Beta".into(),
            description: None,
            budget: 10000.0,
            deadline: None,
            priority: None,
            officer_name: None,
            officer_title: None,
            officer_phone: None,
            officer_email: None,
            client_id: None,
        };
        let p = ps.create(input).unwrap();
        assert_eq!(p.priority, "Medium");

        ps.update(&p.id, UpdateProcurementPayload {
            name: Some("Project Beta Updated".into()),
            description: None,
            budget: None,
            deadline: None,
            priority: Some("Low".into()),
            status: Some("Active".into()),
            officer_name: None,
            officer_title: None,
            officer_phone: None,
            officer_email: None,
            notes: Some("updated note".into()),
        }).unwrap();

        let updated = ps.get(&p.id).unwrap().unwrap();
        assert_eq!(updated.name, "Project Beta Updated");
        assert_eq!(updated.priority, "Low");
        assert_eq!(updated.status, "Active");

        ps.delete(&p.id).unwrap();
        let gone = ps.get(&p.id).unwrap();
        assert!(gone.is_none());
    }

    #[test]
    fn test_mark_stored_flags() {
        let (cs, ps, _db) = setup();

        let c_input = CreateCompanyPayload {
            name: "Stored Co".into(), description: None, pic: None,
            status: None, logo: None, locations: None, contacts: None,
        };
        let c = cs.create(c_input).unwrap();
        cs.mark_stored(&c.company.id).unwrap();
        // Verify via DB directly
        let full = cs.get(&c.company.id).unwrap().unwrap();
        assert!(full.company.is_store);

        let p_input = CreateProcurementPayload {
            name: "Stored Project".into(), description: None, budget: 0.0,
            deadline: None, priority: None, officer_name: None,
            officer_title: None, officer_phone: None, officer_email: None,
            client_id: None,
        };
        let p = ps.create(p_input).unwrap();
        ps.mark_stored(&p.id).unwrap();
    }

    #[test]
    fn test_company_save_sync() {
        use crate::models::company::{Company, CompanyFull, CompanyLocation, Contact};
        let (cs, _ps, _db) = setup();

        let full = CompanyFull {
            company: Company {
                id: "sync-1".into(), name: "Sync Co".into(),
                description: Some("sync".into()), pic: None,
                status: Some("active".into()), logo: None,
                is_store: true, created_at: Some("2026-01-01".into()),
                updated_at: Some("2026-01-02".into()),
            },
            locations: vec![CompanyLocation {
                id: 0, company_id: "sync-1".into(),
                country_code: Some("ID".into()),
                state_province: None, city: None, postal_code: None,
                address_line1: None, address_line2: None,
            }],
            contacts: vec![Contact {
                id: 0, contact_type: "email".into(),
                value: "sync@test.com".into(),
                encrypt: false, censored: false, created_at: None,
            }],
        };
        cs.save_sync(full).unwrap();
        let fetched = cs.get("sync-1").unwrap().unwrap();
        assert_eq!(fetched.company.name, "Sync Co");
        assert!(fetched.company.is_store);
        assert_eq!(fetched.locations.len(), 1);
        assert_eq!(fetched.contacts.len(), 1);
    }

    #[test]
    fn test_procurement_save_sync() {
        use crate::models::procurement::{Procurement, OfficerInfo, ClientInfo, ContactInfo};
        let (_cs, ps, _db) = setup();

        let p = Procurement {
            id: "proc-sync-1".into(),
            code: "PROJ-TEST".into(),
            name: "Sync Proc".into(),
            description: Some("sync desc".into()),
            budget: 25000.0,
            deadline: Some("2026-06-30".into()),
            status: "Active".into(),
            priority: "High".into(),
            notes: Some("note".into()),
            officer: Some(OfficerInfo {
                name: "Officer".into(),
                title: Some("Manager".into()),
                phone: Some(ContactInfo { censored: "+621".into() }),
                email: Some(ContactInfo { censored: "o@t.com".into() }),
            }),
            client: Some(ClientInfo {
                id: "c-1".into(),
                name: "Client Corp".into(),
            }),
            created_at: Some("2026-01-01".into()),
            updated_at: Some("2026-01-02".into()),
        };
        ps.save_sync(p).unwrap();
        let fetched = ps.get("proc-sync-1").unwrap().unwrap();
        assert_eq!(fetched.name, "Sync Proc");
        assert_eq!(fetched.budget, 25000.0);
        assert!(fetched.officer.is_some());
        assert_eq!(fetched.officer.unwrap().name, "Officer");
    }

    #[test]
fn test_empty_list_returns_empty() {
        let (cs, ps, _db) = setup();
        assert!(cs.list().unwrap().is_empty());
        assert!(ps.list().unwrap().is_empty());
        assert!(cs.get("nonexistent").unwrap().is_none());
        assert!(ps.get("nonexistent").unwrap().is_none());
    }
