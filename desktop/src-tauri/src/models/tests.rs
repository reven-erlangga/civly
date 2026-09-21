use crate::models::company::{
    Company, CompanyFull, CompanyLocation, Contact, CreateCompanyPayload,
    CreateContactInput, UpdateCompanyPayload,
};
use crate::models::procurement::{
    ClientInfo, ContactInfo, CreateProcurementPayload, OfficerInfo, Procurement,
    UpdateProcurementPayload,
};
use crate::models::sync::SyncItem;

#[test]
fn test_company_default_fields() {
    let c = Company {
        id: "123".into(),
        name: "Test Co".into(),
        description: None,
        pic: None,
        status: None,
        logo: None,
        code: None, full_address: None, website: None, industry: None,
        city: None, country: None, tax_id: None,
        province: None,
        postal_code: None,
        legal_entity: None,
        founded_year: None,
        employees_count: None,
        is_store: false,
        created_at: None,
        updated_at: None,
    };
    assert_eq!(c.id, "123");
    assert_eq!(c.name, "Test Co");
    assert!(c.description.is_none());
    assert!(!c.is_store);
}

#[test]
fn test_company_full_assembles() {
    let company = Company {
        id: "c1".into(), name: "C".into(), description: Some("desc".into()),
        pic: None, status: Some("active".into()), logo: None,
        code: None, full_address: None, website: None, industry: None,
        city: None, country: None, tax_id: None,
        province: None, postal_code: None, legal_entity: None,
        founded_year: None, employees_count: None,
        is_store: false, created_at: None, updated_at: None,
    };
    let locations = vec![CompanyLocation {
        id: 1, company_id: "c1".into(),
        country_code: Some("ID".into()), state_province: None,
        city: None, postal_code: None, address_line1: None, address_line2: None,
    }];
    let contacts = vec![Contact {
        id: 10, contact_type: "email".into(), value: "a@b.com".into(),
        encrypt: false, censored: false, created_at: None,
    }];
    let full = CompanyFull { company: company.clone(), locations, contacts };
    assert_eq!(full.company.id, company.id);
    assert_eq!(full.locations.len(), 1);
    assert_eq!(full.contacts[0].contact_type, "email");
}

#[test]
fn test_create_company_payload() {
    let payload = CreateCompanyPayload {
        name: "NewCo".into(), description: None, pic: Some("pic".into()),
        status: None, logo: None,
        code: None, full_address: None, website: None, industry: None,
        city: None, country: None, tax_id: None,
        province: None, postal_code: None, legal_entity: None,
        founded_year: None, employees_count: None,
        locations: None,
        contacts: Some(vec![CreateContactInput {
            contact_type: "phone".into(), value: "+621234".into(),
            encrypt: Some(true), censored: None,
        }]),
    };
    assert_eq!(payload.name, "NewCo");
    assert_eq!(payload.contacts.as_ref().unwrap().len(), 1);
}

#[test]
fn test_update_company_payload_all_none() {
    let payload = UpdateCompanyPayload {
        name: None, description: None, pic: None, status: None,
        logo: None, code: None, full_address: None, website: None,
        industry: None, city: None, country: None, tax_id: None,
        province: None, postal_code: None, legal_entity: None,
        founded_year: None, employees_count: None,
        locations: None, contacts: None,
    };
    assert!(payload.name.is_none());
}

#[test]
fn test_company_location_defaults() {
    let loc = CompanyLocation {
        id: 0, company_id: "x".into(), country_code: None,
        state_province: None, city: None, postal_code: None,
        address_line1: None, address_line2: None,
    };
    assert!(loc.country_code.is_none());
}

#[test]
fn test_contact_censored_flag() {
    let c = Contact {
        id: 1, contact_type: "email".into(), value: "test@test.com".into(),
        encrypt: true, censored: true, created_at: None,
    };
    assert!(c.encrypt);
    assert!(c.censored);
}

#[test]
fn test_contact_input_defaults() {
    let input = CreateContactInput {
        contact_type: "web".into(), value: "https://x.com".into(),
        encrypt: None, censored: None,
    };
    assert_eq!(input.contact_type, "web");
}

// ==================== PROCUREMENT MODEL TESTS ====================

#[test]
fn test_procurement_default_priority() {
    let p = Procurement {
        id: "p1".into(), code: "PROJ-ABCD".into(),
        name: "Test".into(), description: None,
        budget: 0.0, deadline: None, status: "Draft".into(),
        priority: "Medium".into(), notes: None,
        service_provider: None, client_id: None, procurement_type_id: None, procurement_form_id: None,
        start_date: None, category: None, currency: None, location: None, progress: None,
        officer: None, client: None, created_at: None, updated_at: None,
    };
    assert_eq!(p.priority, "Medium");
    assert_eq!(p.status, "Draft");
}

#[test]
fn test_procurement_with_officer() {
    let p = Procurement {
        id: "p2".into(), code: "PROJ-EFGH".into(), name: "With Officer".into(),
        description: Some("desc".into()), budget: 50000.0,
        deadline: Some("2026-12-31".into()), status: "Active".into(),
        priority: "High".into(), notes: Some("urgent".into()),
        service_provider: Some("PT. Kontraktor".into()), client_id: Some("c1".into()),
        procurement_type_id: None, procurement_form_id: None,
        start_date: Some("2026-06-01".into()), category: Some("Infra".into()),
        currency: Some("IDR".into()), location: Some("Jakarta".into()), progress: Some(40.0),
        officer: Some(OfficerInfo {
            name: "Budi".into(),
            title: Some("Manager".into()),
            phone: Some(ContactInfo { censored: "+62811".into() }),
            email: Some(ContactInfo { censored: "b@t.com".into() }),
        }),
        client: Some(ClientInfo { id: "c1".into(), name: "Client Co".into() }),
        created_at: Some("2026-01-01".into()),
        updated_at: Some("2026-01-15".into()),
    };
    assert_eq!(p.officer.as_ref().unwrap().name, "Budi");
    assert_eq!(p.client.as_ref().unwrap().name, "Client Co");
    assert_eq!(p.budget, 50000.0);
}

#[test]
fn test_create_procurement_payload() {
    let input = CreateProcurementPayload {
        name: "New Project".into(), description: Some("desc".into()),
        budget: 100000.0, deadline: None, priority: Some("Low".into()),
        start_date: None, category: None, currency: None, location: None, progress: None,
        service_provider: None, client_id: None,
        officer_name: None, officer_title: None,
        officer_phone: None, officer_email: None,
    };
    assert_eq!(input.name, "New Project");
    assert_eq!(input.budget, 100000.0);
}

#[test]
fn test_update_procurement_payload_partial() {
    let input = UpdateProcurementPayload {
        name: Some("Updated".into()), description: None, budget: None,
        deadline: None, priority: None, status: Some("Active".into()),
        start_date: None, category: None, currency: None, location: None, progress: None,
        service_provider: None,
        officer_name: None, officer_title: None,
        officer_phone: None, officer_email: None, notes: Some("note".into()),
    };
    assert_eq!(input.name.as_deref(), Some("Updated"));
    assert_eq!(input.status.as_deref(), Some("Active"));
    assert!(input.budget.is_none());
}

#[test]
fn test_officer_info_without_contact() {
    let officer = OfficerInfo {
        name: "Solo".into(), title: None, phone: None, email: None,
    };
    assert_eq!(officer.name, "Solo");
    assert!(officer.phone.is_none());
}

#[test]
fn test_contact_info_censored() {
    let c = ContactInfo { censored: "+628111112222".into() };
    assert_eq!(c.censored, "+628111112222");
}

// ==================== SYNC MODEL TESTS ====================

#[test]
fn test_sync_item_fields() {
    let item = SyncItem {
        id: 42, entity_type: "company".into(),
        action: "create".into(), payload: r#"{"name":"Test"}"#.into(),
        idempotency_key: "uuid-1".into(), retry_count: 0, created_at: 0,
    };
    assert_eq!(item.id, 42);
    assert_eq!(item.entity_type, "company");
    assert_eq!(item.action, "create");
    assert!(item.payload.contains("Test"));
}

#[test]
fn test_sync_item_empty_payload() {
    let item = SyncItem {
        id: 0, entity_type: "".into(),
        action: "".into(), payload: "".into(),
        idempotency_key: "".into(), retry_count: 0, created_at: 0,
    };
    assert!(item.entity_type.is_empty());
    assert!(item.payload.is_empty());
}
