use std::sync::Arc;
use crate::repositories::local_db::LocalDb;
use crate::services::company_service::CompanyService;
use crate::services::procurement_service::ProcurementService;
use crate::models::company::{
    CreateCompanyPayload, CreateContactInput, CreateLocationInput, UpdateCompanyPayload,
};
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
            code: Some("TC-001".into()),
            full_address: Some("Jl. Test 1".into()),
            website: Some("https://testcorp.id".into()),
            industry: Some("Teknologi".into()),
            city: Some("Jakarta".into()),
            country: Some("Indonesia".into()),
            tax_id: Some("00.111.222.3-444.000".into()),
            province: Some("DKI Jakarta".into()),
            postal_code: Some("12190".into()),
            legal_entity: Some("PT".into()),
            founded_year: Some(2015),
            employees_count: Some(100),
            locations: None,
            contacts: None,
        };
        let result = cs.create(input).unwrap();
        assert_eq!(result.company.name, "Test Corp");
        assert_eq!(result.company.province.as_deref(), Some("DKI Jakarta"));
        assert_eq!(result.company.postal_code.as_deref(), Some("12190"));
        assert_eq!(result.company.legal_entity.as_deref(), Some("PT"));
        assert_eq!(result.company.founded_year, Some(2015));
        assert_eq!(result.company.employees_count, Some(100));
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
            code: None, full_address: None, website: None, industry: None,
            city: None, country: None, tax_id: None,
            province: None, postal_code: None, legal_entity: None,
            founded_year: None, employees_count: None,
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
            code: None, full_address: None, website: None, industry: None,
            city: None, country: None, tax_id: None,
            province: Some("Jawa Barat".into()),
            postal_code: None, legal_entity: None,
            founded_year: None, employees_count: None,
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
            code: None, full_address: None, website: None, industry: None,
            city: None, country: None, tax_id: None,
            province: None, postal_code: None, legal_entity: None,
            founded_year: None, employees_count: None,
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
            start_date: Some("2026-06-01".into()),
            category: Some("Infra".into()),
            currency: Some("IDR".into()),
            location: Some("Jakarta".into()),
            progress: Some(30.0),
            service_provider: None,
            client_id: None,
            officer_name: Some("Budi".into()),
            officer_title: Some("Manager".into()),
            officer_phone: Some("+62811".into()),
            officer_email: Some("budi@test.com".into()),
        };
        let p = ps.create(input).unwrap();
        assert_eq!(p.name, "Project Alpha");
        assert!(p.code.starts_with("PROJ-"));
        assert_eq!(p.budget, 50000.0);
        assert_eq!(p.status, "Draft");
        assert_eq!(p.priority, "High");
        assert_eq!(p.start_date.as_deref(), Some("2026-06-01"));
        assert_eq!(p.location.as_deref(), Some("Jakarta"));
        assert_eq!(p.progress, Some(30.0));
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
            start_date: None,
            category: None,
            currency: None,
            location: None,
            progress: None,
            service_provider: None,
            client_id: None,
            officer_name: None,
            officer_title: None,
            officer_phone: None,
            officer_email: None,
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
            start_date: None,
            category: None,
            currency: None,
            location: None,
            progress: None,
            service_provider: None,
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
            status: None, logo: None,
            code: None, full_address: None, website: None, industry: None,
            city: None, country: None, tax_id: None,
            province: None, postal_code: None, legal_entity: None,
            founded_year: None, employees_count: None,
            locations: None, contacts: None,
        };
        let c = cs.create(c_input).unwrap();
        cs.mark_stored(&c.company.id).unwrap();
        // Verify via DB directly
        let full = cs.get(&c.company.id).unwrap().unwrap();
        assert!(full.company.is_store);

        let p_input = CreateProcurementPayload {
            name: "Stored Project".into(), description: None, budget: 0.0,
            deadline: None, priority: None,
            start_date: None, category: None, currency: None, location: None, progress: None,
            service_provider: None, client_id: None,
            officer_name: None,
            officer_title: None, officer_phone: None, officer_email: None,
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
                code: Some("SYNC-1".into()), full_address: Some("Jl. Sync".into()),
                website: None, industry: Some("Konstruksi".into()),
                city: Some("Bogor".into()), country: Some("Indonesia".into()),
                tax_id: None,
                province: Some("Jawa Barat".into()), postal_code: Some("17530".into()),
                legal_entity: Some("PT".into()), founded_year: Some(2001),
                employees_count: Some(50),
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
    fn test_company_save_sync_batch() {
        use crate::models::company::{Company, CompanyFull};
        let (_cs, _ps, db) = setup();

        let make = |id: &str, name: &str| CompanyFull {
            company: Company {
                id: id.into(), name: name.into(), description: None, pic: None,
                status: Some("active".into()), logo: None, code: None, full_address: None,
                website: None, industry: None, city: None, country: None, tax_id: None,
                province: None, postal_code: None, legal_entity: None,
                founded_year: None, employees_count: None, is_store: true,
                created_at: None, updated_at: None,
            },
            locations: vec![],
            contacts: vec![],
        };

        // An empty batch is a no-op.
        db.save_companies_sync(&[]).unwrap();

        db.save_companies_sync(&[make("batch-1", "Batch One"), make("batch-2", "Batch Two")])
            .unwrap();
        assert_eq!(db.count_companies("").unwrap(), 2);
        assert_eq!(db.get_company("batch-2").unwrap().unwrap().name, "Batch Two");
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
            service_provider: Some("PT. Penyedia".into()),
            client_id: Some("c-1".into()),
            procurement_type_id: None,
            procurement_form_id: None,
            start_date: Some("2026-06-01".into()),
            category: Some("Infra".into()),
            currency: Some("IDR".into()),
            location: Some("Bandung".into()),
            progress: Some(45.0),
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
    fn test_procurement_save_sync_batch() {
        use crate::models::procurement::Procurement;
        let (_cs, _ps, db) = setup();

        let make = |id: &str, name: &str| Procurement {
            id: id.into(),
            code: "PRC".into(),
            name: name.into(),
            description: None,
            budget: 1000.0,
            deadline: None,
            status: "Active".into(),
            priority: "Medium".into(),
            notes: None,
            service_provider: None,
            client_id: None,
            procurement_type_id: None,
            procurement_form_id: None,
            start_date: None,
            category: None,
            currency: None,
            location: None,
            progress: None,
            officer: None,
            client: None,
            created_at: None,
            updated_at: None,
        };

        db.save_procurements_sync(&[]).unwrap();
        db.save_procurements_sync(&[make("pb-1", "Batch A"), make("pb-2", "Batch B")])
            .unwrap();

        let (total, _active, _completed) = db.procurement_stats().unwrap();
        assert_eq!(total, 2);
        assert_eq!(db.get_procurement("pb-2").unwrap().unwrap().name, "Batch B");
    }

    #[test]
fn test_empty_list_returns_empty() {
        let (cs, ps, _db) = setup();
        assert!(cs.list().unwrap().is_empty());
        assert!(ps.list().unwrap().is_empty());
        assert!(cs.get("nonexistent").unwrap().is_none());
        assert!(ps.get("nonexistent").unwrap().is_none());
    }

    #[test]
    fn test_company_list_page_and_batched_relations() {
        let (cs, _ps, _db) = setup();
        for i in 0..5 {
            let input = CreateCompanyPayload {
                name: format!("Company {:02}", i),
                description: None,
                pic: None,
                status: None,
                logo: None,
                code: Some(format!("C-{:02}", i)),
                full_address: None,
                website: None,
                industry: None,
                city: Some("Jakarta".into()),
                country: None,
                tax_id: None,
                province: None,
                postal_code: None,
                legal_entity: None,
                founded_year: None,
                employees_count: None,
                locations: Some(vec![CreateLocationInput {
                    country_code: None,
                    state_province: None,
                    city: Some("Jakarta".into()),
                    postal_code: None,
                    address_line1: Some("Jl. Test".into()),
                    address_line2: None,
                }]),
                contacts: Some(vec![CreateContactInput {
                    contact_type: "Email".into(),
                    value: format!("c{}@example.com", i),
                    encrypt: None,
                    censored: None,
                }]),
            };
            cs.create(input).unwrap();
        }

        let page = cs.list_page(2, 0, Some("Company".into())).unwrap();
        assert_eq!(page.total, 5);
        assert_eq!(page.items.len(), 2);
        assert!(page.items.iter().all(|c| c.contacts.len() == 1));
        assert!(page.items.iter().all(|c| c.locations.len() == 1));

        let second = cs.list_page(2, 2, None).unwrap();
        assert_eq!(second.items.len(), 2);

        let search = cs.list_page(10, 0, Some("Company 03".into())).unwrap();
        assert_eq!(search.total, 1);

        let all = cs.list().unwrap();
        assert_eq!(all.len(), 5);
        assert!(all.iter().all(|c| c.contacts.len() == 1 && c.locations.len() == 1));
    }

    #[test]
    fn test_procurement_list_page() {
        let (_cs, ps, _db) = setup();
        for i in 0..3 {
            let input = CreateProcurementPayload {
                name: format!("Project {}", i),
                description: Some("test".into()),
                budget: 0.0,
                deadline: None,
                priority: None,
                start_date: None,
                category: None,
                currency: None,
                location: None,
                progress: None,
                service_provider: None,
                client_id: None,
                officer_name: None,
                officer_title: None,
                officer_phone: None,
                officer_email: None,
            };
            ps.create(input).unwrap();
        }

        let page = ps.list_page(2, 0, Some("Project".into()), None).unwrap();
        assert_eq!(page.total, 3);
        assert_eq!(page.items.len(), 2);

        let none = ps.list_page(10, 0, None, Some("Nonexistent".into())).unwrap();
        assert_eq!(none.total, 0);
    }

    #[test]
    fn test_local_search_dashboard_and_company_procurements() {
        let (cs, ps, db) = setup();

        let company = cs
            .create(CreateCompanyPayload {
                name: "Acme Corp".into(),
                description: None,
                pic: Some("Budi".into()),
                status: None,
                logo: None,
                code: Some("AC-1".into()),
                full_address: None,
                website: None,
                industry: None,
                city: Some("Bandung".into()),
                country: None,
                tax_id: None,
                province: None,
                postal_code: None,
                legal_entity: None,
                founded_year: None,
                employees_count: None,
                locations: None,
                contacts: Some(vec![CreateContactInput {
                    contact_type: "Email".into(),
                    value: "hello@acme.test".into(),
                    encrypt: None,
                    censored: None,
                }]),
            })
            .unwrap();

        ps.create(CreateProcurementPayload {
            name: "Acme Road Project".into(),
            description: Some("jalan".into()),
            budget: 0.0,
            deadline: None,
            priority: None,
            start_date: None,
            category: None,
            currency: None,
            location: None,
            progress: None,
            service_provider: None,
            client_id: Some(company.company.id.clone()),
            officer_name: None,
            officer_title: None,
            officer_phone: None,
            officer_email: None,
        })
        .unwrap();

        assert_eq!(db.search_companies("acme", 5).unwrap().len(), 1);
        assert_eq!(db.search_companies("hello@acme", 5).unwrap().len(), 1);
        assert_eq!(db.search_companies("tidak-ada", 5).unwrap().len(), 0);
        assert_eq!(db.search_procurements("Road", 5).unwrap().len(), 1);
        assert_eq!(
            db.list_procurements_by_client(&company.company.id, 20)
                .unwrap()
                .len(),
            1
        );
        assert_eq!(db.count_companies("").unwrap(), 1);
        let (total, _, _) = db.procurement_stats().unwrap();
        assert_eq!(total, 1);
        assert_eq!(db.list_company_summaries(5).unwrap().len(), 1);
    }
