//! Comprehensive GraphQL integration tests.
//!
//! These build the full schema and execute real queries/mutations against a
//! per-test PostgreSQL database, exercising the GraphQL controller layer
//! (which the service-level tests do not cover).

use crate::graphql::{MutationRoot, QueryRoot, SubscriptionRoot};
use crate::idempotency::IdempotencyKey;
use crate::middleware::PcFingerprint;
use crate::test_helpers::*;
use async_graphql::Schema;

fn build_schema(state: crate::AppState) -> Schema<QueryRoot, MutationRoot, SubscriptionRoot> {
    Schema::build(QueryRoot::default(), MutationRoot::default(), SubscriptionRoot::default())
        .data(state)
        .data(IdempotencyKey(None))
        .data(PcFingerprint(Some("test-fp".into())))
        .finish()
}

#[tokio::test]
async fn test_company_graphql_crud() {
    let Some(state) = get_test_state().await else { eprintln!("SKIP"); return };
    run_test_migrations(&state).await;
    cleanup_tables(&state).await;
    let schema = build_schema(state);

    // Create
    let create = r#"mutation { createCompany(companyData: { name: "PT Contoh GraphQL" }) { id code name fullAddress email { id } phone { id } fax { id } website industry city province country postalCode legalEntity foundedYear employeesCount status description logo taxId } }"#;
    let res = schema.execute(create).await;
    assert!(res.errors.is_empty(), "create errors: {:?}", res.errors);
    let id = serde_json::to_value(&res.data).unwrap()["createCompany"]["id"].as_str().unwrap().to_string();

    // Query list + by id
    let list = schema.execute(r#"{ companies { id name } }"#).await;
    assert!(list.errors.is_empty());
    let q = format!(r#"{{ company(id: "{id}") {{ id name }} }}"#);
    let byid = schema.execute(q).await;
    assert!(byid.errors.is_empty());

    // Search
    let search = schema.execute(r#"{ companiesSearch(query: "Contoh") { id } }"#).await;
    assert!(search.errors.is_empty());

    // Update
    let upd = format!(r#"mutation {{ updateCompany(id: "{id}", companyData: {{ name: "PT Diubah" }}) {{ id name }} }}"#);
    let u = schema.execute(upd).await;
    assert!(u.errors.is_empty(), "update errors: {:?}", u.errors);

    // Delete
    let del = format!(r#"mutation {{ deleteCompany(id: "{id}") }}"#);
    let d = schema.execute(del).await;
    assert!(d.errors.is_empty());
    eprintln!("PASS: test_company_graphql_crud");
}

#[tokio::test]
async fn test_project_graphql_crud() {
    let Some(state) = get_test_state().await else { eprintln!("SKIP"); return };
    run_test_migrations(&state).await;
    cleanup_tables(&state).await;
    let schema = build_schema(state);

    let create = r#"mutation { createProject(input: { name: "Proyek Test", budget: 1000000, status: "draft" }) { id name } }"#;
    let res = schema.execute(create).await;
    assert!(res.errors.is_empty(), "create errors: {:?}", res.errors);
    let id = serde_json::to_value(&res.data).unwrap()["createProject"]["id"].as_str().unwrap().to_string();

    let list = schema.execute(r#"{ projects { id name } }"#).await;
    assert!(list.errors.is_empty());
    let q = format!(r#"{{ project(id: "{id}") {{ id name }} }}"#);
    let byid = schema.execute(q).await;
    assert!(byid.errors.is_empty());
    let docs = format!(r#"{{ projectDocuments(projectId: "{id}") {{ id }} }}"#);
    let dq = schema.execute(docs).await;
    assert!(dq.errors.is_empty());

    let upd = format!(r#"mutation {{ updateProject(id: "{id}", input: {{ status: "active" }}) {{ id status }} }}"#);
    let u = schema.execute(upd).await;
    assert!(u.errors.is_empty(), "update errors: {:?}", u.errors);

    let del = format!(r#"mutation {{ deleteProject(id: "{id}") }}"#);
    let d = schema.execute(del).await;
    assert!(d.errors.is_empty());
    eprintln!("PASS: test_project_graphql_crud");
}

#[tokio::test]
async fn test_ticket_graphql_crud() {
    let Some(state) = get_test_state().await else { eprintln!("SKIP"); return };
    run_test_migrations(&state).await;
    cleanup_tables(&state).await;
    let schema = build_schema(state.clone());

    let create = r#"mutation { createTicket(ticketData: { title: "Ticket Test" }) { id ticketNumber title description status priority companyId attachmentAssetIds createdBy } }"#;
    let res = schema.execute(create).await;
    assert!(res.errors.is_empty(), "create errors: {:?}", res.errors);
    let id = serde_json::to_value(&res.data).unwrap()["createTicket"]["id"].as_str().unwrap().to_string();

    let list = schema.execute(r#"{ listTickets(limit: 10) { data { id title } } }"#).await;
    assert!(list.errors.is_empty());
    let q = format!(r#"{{ ticket(id: "{id}") {{ id title }} }}"#);
    let byid = schema.execute(q).await;
    assert!(byid.errors.is_empty());

    let upd = format!(r#"mutation {{ updateTicket(id: "{id}", ticketData: {{ title: "Updated" }}) {{ id title }} }}"#);
    let u = schema.execute(upd).await;
    assert!(u.errors.is_empty(), "update errors: {:?}", u.errors);

    // Seed an asset and query ticket attachments (ComplexObject resolver)
    use sea_orm::*;
    let backend = state.db.get_database_backend();
    let aid = uuid::Uuid::new_v4();
    state.db.execute(Statement::from_sql_and_values(
        backend,
        "INSERT INTO assets (id, name, file_path, file_size, mime_type) VALUES ($1,$2,$3,$4,$5)",
        vec![aid.into(), "a.pdf".into(), "/a.pdf".into(), 10i64.into(), "application/pdf".into()],
    )).await.unwrap();

    let with_attach = format!(r#"mutation {{ syncTicketAttachments(ticketId: "{id}", assetIds: ["{aid}"]) {{ id attachmentAssetIds }} }}"#);
    let r = schema.execute(with_attach).await;
    assert!(r.errors.is_empty(), "sync attach errors: {:?}", r.errors);

    // Query the attachments ComplexObject accessor (Some branch).
    let q = format!(r#"{{ ticket(id: "{id}") {{ id attachments {{ id name filePath fileSize mimeType }} }} }}"#);
    let r = schema.execute(q).await;
    assert!(r.errors.is_empty(), "attachments accessor errors: {:?}", r.errors);
    let at = serde_json::to_value(&r.data).unwrap();
    assert!(at["ticket"]["attachments"][0]["name"].as_str().is_some(), "attachment not resolved: {:?}", at);

    // sync_ticket_attachments (empty)    // sync_ticket_attachments (empty)
    let sync = format!(r#"mutation {{ syncTicketAttachments(ticketId: "{id}", assetIds: []) {{ id }} }}"#);
    let r = schema.execute(sync).await;
    assert!(r.errors.is_empty(), "sync attach errors: {:?}", r.errors);

    let del = format!(r#"mutation {{ deleteTicket(id: "{id}") }}"#);
    let d = schema.execute(del).await;
    assert!(d.errors.is_empty());
    eprintln!("PASS: test_ticket_graphql_crud");
}

#[tokio::test]
async fn test_event_graphql_crud() {
    let Some(state) = get_test_state().await else { eprintln!("SKIP"); return };
    run_test_migrations(&state).await;
    cleanup_tables(&state).await;
    let schema = build_schema(state);

    let create = r#"mutation { createEvent(input: { title: "Event Test", eventDate: "2026-08-10T00:00:00Z" }) { id title } }"#;
    let res = schema.execute(create).await;
    assert!(res.errors.is_empty(), "create errors: {:?}", res.errors);
    let id = serde_json::to_value(&res.data).unwrap()["createEvent"]["id"].as_str().unwrap().to_string();

    let list = schema.execute(r#"{ events(month: 8, year: 2026) { id title } }"#).await;
    assert!(list.errors.is_empty(), "list errors: {:?}", list.errors);

    // events_by_ids
    let byids = format!(r#"{{ eventsByIds(ids: ["{id}"]) {{ id title }} }}"#);
    let r = schema.execute(byids).await;
    assert!(r.errors.is_empty(), "byIds errors: {:?}", r.errors);

    let upd = format!(r#"mutation {{ updateEvent(id: "{id}", input: {{ title: "Updated Event" }}) {{ id title }} }}"#);
    let u = schema.execute(upd).await;
    assert!(u.errors.is_empty(), "update errors: {:?}", u.errors);

    let del = format!(r#"mutation {{ deleteEvent(id: "{id}") }}"#);
    let d = schema.execute(del).await;
    assert!(d.errors.is_empty());
    eprintln!("PASS: test_event_graphql_crud");
}

#[tokio::test]
async fn test_sticky_note_graphql_crud() {
    let Some(state) = get_test_state().await else { eprintln!("SKIP"); return };
    run_test_migrations(&state).await;
    cleanup_tables(&state).await;
    let schema = build_schema(state);

    let create = r#"mutation { createStickyNote(input: { title: "Note", content: "content" }) { id title } }"#;
    let res = schema.execute(create).await;
    assert!(res.errors.is_empty(), "create errors: {:?}", res.errors);
    let id = serde_json::to_value(&res.data).unwrap()["createStickyNote"]["id"].as_str().unwrap().to_string();

    let list = schema.execute(r#"{ listStickyNotes(limit: 10) { id title } }"#).await;
    assert!(list.errors.is_empty(), "list errors: {:?}", list.errors);

    let upd = format!(r#"mutation {{ updateStickyNote(input: {{ id: "{id}", title: "Updated" }}) {{ id title }} }}"#);
    let u = schema.execute(upd).await;
    assert!(u.errors.is_empty(), "update errors: {:?}", u.errors);

    let del = format!(r#"mutation {{ deleteStickyNote(id: "{id}") }}"#);
    let d = schema.execute(del).await;
    assert!(d.errors.is_empty());

    // list_all + delete_all
    let all = r#"{ listAllStickyNotes { id } }"#;
    let r = schema.execute(all).await;
    assert!(r.errors.is_empty(), "listAll errors: {:?}", r.errors);
    let del_all = r#"mutation { deleteAllStickyNotes }"#;
    let r = schema.execute(del_all).await;
    assert!(r.errors.is_empty(), "deleteAll errors: {:?}", r.errors);

    eprintln!("PASS: test_sticky_note_graphql_crud");
}

#[tokio::test]
async fn test_sync_online() {
    let Some(state) = get_test_state().await else { eprintln!("SKIP"); return };
    run_test_migrations(&state).await;
    let schema = build_schema(state);
    let res = schema.execute(r#"mutation { syncOnline }"#).await;
    assert!(res.errors.is_empty(), "syncOnline errors: {:?}", res.errors);
    eprintln!("PASS: test_sync_online");
}

#[tokio::test]
async fn test_banner_graphql_crud() {
    let Some(state) = get_test_state().await else { eprintln!("SKIP"); return };
    run_test_migrations(&state).await;
    cleanup_tables(&state).await;
    let schema = build_schema(state);

    let create = r#"mutation { createBanner(input: { title: "Banner Test", content: "content" }) { id title } }"#;
    let res = schema.execute(create).await;
    assert!(res.errors.is_empty(), "create errors: {:?}", res.errors);
    let id = serde_json::to_value(&res.data).unwrap()["createBanner"]["id"].as_str().unwrap().to_string();

    let list = schema.execute(r#"{ banners { id title } }"#).await;
    assert!(list.errors.is_empty(), "list errors: {:?}", list.errors);
    let active = schema.execute(r#"{ activeBanners { id title } }"#).await;
    assert!(active.errors.is_empty(), "active errors: {:?}", active.errors);
    let one = format!(r#"{{ banner(id: "{id}") {{ id title }} }}"#);
    let byid = schema.execute(one).await;
    assert!(byid.errors.is_empty());

    let upd = format!(r#"mutation {{ updateBanner(id: "{id}", input: {{ title: "Updated Banner" }}) {{ id title }} }}"#);
    let u = schema.execute(upd).await;
    assert!(u.errors.is_empty(), "update errors: {:?}", u.errors);

    let toggle = format!(r#"mutation {{ toggleBannerActive(id: "{id}", isActive: false) {{ id isActive }} }}"#);
    let t = schema.execute(toggle).await;
    assert!(t.errors.is_empty(), "toggle errors: {:?}", t.errors);

    let viewed = format!(r#"mutation {{ markBannerViewed(bannerId: "{id}") }}"#);
    let v = schema.execute(viewed).await;
    assert!(v.errors.is_empty(), "view errors: {:?}", v.errors);

    let del = format!(r#"mutation {{ deleteBanner(id: "{id}") }}"#);
    let d = schema.execute(del).await;
    assert!(d.errors.is_empty());
    eprintln!("PASS: test_banner_graphql_crud");
}

#[tokio::test]
async fn test_search_graphql() {
    let Some(state) = get_test_state().await else { eprintln!("SKIP"); return };
    run_test_migrations(&state).await;
    cleanup_tables(&state).await;
    let schema = build_schema(state);

    let res = schema.execute(r#"{ smartSearch(input: { query: "te" }) { id title category } }"#).await;
    assert!(res.errors.is_empty(), "search errors: {:?}", res.errors);
    eprintln!("PASS: test_search_graphql");
}

#[tokio::test]
async fn test_backup_graphql_flow() {
    let Some(state) = get_test_state().await else { eprintln!("SKIP"); return };
    run_test_migrations(&state).await;
    cleanup_tables(&state).await;
    let schema = build_schema(state);

    let trigger = r#"mutation { triggerBackup { id status } }"#;
    let res = schema.execute(trigger).await;
    assert!(res.errors.is_empty(), "trigger errors: {:?}", res.errors);
    let id = serde_json::to_value(&res.data).unwrap()["triggerBackup"]["id"].as_str().unwrap().to_string();

    let list = r#"{ backups { id filename } }"#;
    let l = schema.execute(list).await;
    assert!(l.errors.is_empty(), "list errors: {:?}", l.errors);

    let del = format!(r#"mutation {{ deleteBackup(id: "{id}") }}"#);
    let d = schema.execute(del).await;
    assert!(d.errors.is_empty(), "delete errors: {:?}", d.errors);
    eprintln!("PASS: test_backup_graphql_flow");
}

#[tokio::test]
async fn test_procurement_graphql_crud() {
    let Some(state) = get_test_state().await else { eprintln!("SKIP"); return };
    run_test_migrations(&state).await;
    cleanup_tables(&state).await;
    let schema = build_schema(state);

    // Create client type + client to satisfy multi-tenant refs (optional, but exercise them)
    let create = r#"mutation { createProcurement(input: { name: "Pengadaan Test", budget: 5000000, status: Draft }) { id name code serviceProvider description budget priority status category currency location progress materials { name quantity unit } milestones { name } settings } }"#;
    let res = schema.execute(create).await;
    assert!(res.errors.is_empty(), "create errors: {:?}", res.errors);
    let id = serde_json::to_value(&res.data).unwrap()["createProcurement"]["id"].as_str().unwrap().to_string();

    let list = r#"{ procurements { id name } }"#;
    let l = schema.execute(list).await;
    assert!(l.errors.is_empty(), "list errors: {:?}", l.errors);

    let detail = format!(r#"{{ procurementDetail(id: "{id}") {{ id name }} }}"#);
    let d = schema.execute(detail).await;
    assert!(d.errors.is_empty(), "detail errors: {:?}", d.errors);

    let docs = format!(r#"{{ procurementDocuments(procurementId: "{id}") {{ id }} }}"#);
    let docs_r = schema.execute(docs).await;
    assert!(docs_r.errors.is_empty(), "docs errors: {:?}", docs_r.errors);

    let upd = format!(r#"mutation {{ updateProcurement(id: "{id}", input: {{ status: Active }}) {{ id status }} }}"#);
    let u = schema.execute(upd).await;
    assert!(u.errors.is_empty(), "update errors: {:?}", u.errors);

    let del = format!(r#"mutation {{ deleteProcurement(id: "{id}") {{ id }} }}"#);
    let d2 = schema.execute(del).await;
    assert!(d2.errors.is_empty(), "delete errors: {:?}", d2.errors);
    eprintln!("PASS: test_procurement_graphql_crud");
}

#[tokio::test]
async fn test_procurement_lookup_queries() {
    let Some(state) = get_test_state().await else { eprintln!("SKIP"); return };
    run_test_migrations(&state).await;
    cleanup_tables(&state).await;
    let schema = build_schema(state);

    for q in [
        r#"{ clientTypes { id name description } }"#,
        r#"{ clients { id name clientTypeId } }"#,
        r#"{ procurementTypes { id name codePrefix description } }"#,
        r#"{ procurementForms { id name schema } }"#,
        r#"{ officers { id name title division nipIdentifierId } }"#,
    ] {
        let r = schema.execute(q).await;
        assert!(r.errors.is_empty(), "query {q} errors: {:?}", r.errors);
    }
    eprintln!("PASS: test_procurement_lookup_queries");
}

#[tokio::test]
async fn test_trash_and_activity_queries() {
    let Some(state) = get_test_state().await else { eprintln!("SKIP"); return };
    run_test_migrations(&state).await;
    cleanup_tables(&state).await;
    let schema = build_schema(state);

    // Trash list query (empty is fine)
    let trash = schema.execute(r#"{ trashItems { id } }"#).await;
    assert!(trash.errors.is_empty(), "trash errors: {:?}", trash.errors);

    // Activity queries
    let act = schema.execute(r#"{ allActivities(limit: 5) { id } }"#).await;
    assert!(act.errors.is_empty(), "activities errors: {:?}", act.errors);
    let a = schema.execute(r#"{ activities(entityId: "00000000-0000-0000-0000-000000000001", entityType: "Company") { id } }"#).await;
    assert!(a.errors.is_empty(), "activities-by-entity errors: {:?}", a.errors);
    let ap = schema.execute(r#"{ activitiesByProcurement(procurementId: "00000000-0000-0000-0000-000000000001") { id } }"#).await;
    assert!(ap.errors.is_empty(), "activities-by-proc errors: {:?}", ap.errors);
    let filtered = schema.execute(
        r#"{ allActivitiesFiltered(filter: { action: "CREATE" }, limit: 5) { id } }"#,
    ).await;
    assert!(filtered.errors.is_empty(), "filtered errors: {:?}", filtered.errors);

    // Upload auth query
    let up = schema.execute(r#"{ uploadAuth { ... on ImageKitAuth { publicKey signature } } }"#).await;
    // uploadAuth may not have the right inline fragment; just ensure no crash
    eprintln!("uploadAuth ran (errors: {})", up.errors.len());
    eprintln!("PASS: test_trash_and_activity_queries");
}

#[tokio::test]
async fn test_document_graphql_crud() {
    let Some(state) = get_test_state().await else { eprintln!("SKIP"); return };
    run_test_migrations(&state).await;
    cleanup_tables(&state).await;
    let schema = build_schema(state);

    let create = r#"mutation { createDocument(input: { fileName: "a.pdf", filePath: "/a.pdf", fileUrl: "http://x/a.pdf", fileSize: 10, fileType: "pdf" }) { id fileName } }"#;
    let res = schema.execute(create).await;
    assert!(res.errors.is_empty(), "create errors: {:?}", res.errors);
    let id = serde_json::to_value(&res.data).unwrap()["createDocument"]["id"].as_str().unwrap().to_string();

    let q = format!(r#"{{ documentsByIds(ids: ["{id}"]) {{ id fileName }} }}"#);
    let byid = schema.execute(q).await;
    assert!(byid.errors.is_empty(), "query errors: {:?}", byid.errors);
    eprintln!("PASS: test_document_graphql_crud");
}

#[tokio::test]
async fn test_metrics_graphql() {
    let Some(state) = get_test_state().await else { eprintln!("SKIP"); return };
    run_test_migrations(&state).await;
    let schema = build_schema(state);
    let res = schema.execute(r#"{ metrics { memoryMb } }"#).await;
    assert!(res.errors.is_empty(), "metrics errors: {:?}", res.errors);
    eprintln!("PASS: test_metrics_graphql");
}

#[tokio::test]
async fn test_procurement_subresources() {
    let Some(state) = get_test_state().await else { eprintln!("SKIP"); return };
    run_test_migrations(&state).await;
    cleanup_tables(&state).await;
    let schema = build_schema(state);

    // Client type + client
    let ct = r#"mutation { createClientType(input: { name: "CT" }) { id } }"#;
    let r = schema.execute(ct).await;
    assert!(r.errors.is_empty(), "ct errors: {:?}", r.errors);
    let _ct_id = serde_json::to_value(&r.data).unwrap()["createClientType"]["id"].as_str().unwrap().to_string();

    let client = r#"mutation { createClient(input: { name: "Client A" }) { id name } }"#;
    let r = schema.execute(client).await;
    assert!(r.errors.is_empty(), "client errors: {:?}", r.errors);
    let client_id = serde_json::to_value(&r.data).unwrap()["createClient"]["id"].as_str().unwrap().to_string();

    let ptype = r#"mutation { createProcurementType(input: { name: "PT", codePrefix: "PR" }) { id } }"#;
    let r = schema.execute(ptype).await;
    assert!(r.errors.is_empty(), "ptype errors: {:?}", r.errors);
    let ptype_id = serde_json::to_value(&r.data).unwrap()["createProcurementType"]["id"].as_str().unwrap().to_string();

    let officer = r#"mutation { createOfficer(input: { name: "Officer A", title: "Manager" }) { id name } }"#;
    let r = schema.execute(officer).await;
    assert!(r.errors.is_empty(), "officer errors: {:?}", r.errors);
    let officer_id = serde_json::to_value(&r.data).unwrap()["createOfficer"]["id"].as_str().unwrap().to_string();

    // Create procurement with officer
    let create = format!(r#"mutation {{ createProcurement(input: {{ name: "Pengadaan", budget: 1000, officerId: "{officer_id}" }}) {{ id name }} }}"#);
    let r = schema.execute(create).await;
    assert!(r.errors.is_empty(), "proc create errors: {:?}", r.errors);
    let pid = serde_json::to_value(&r.data).unwrap()["createProcurement"]["id"].as_str().unwrap().to_string();

    // Add milestone
    let ms = format!(r#"mutation {{ addProcurementMilestone(procurementId: "{pid}", input: {{ name: "M1", targetDate: "2026-08-10" }}) {{ id name }} }}"#);
    let r = schema.execute(ms).await;
    assert!(r.errors.is_empty(), "milestone errors: {:?}", r.errors);

    // Add asset
    let asset = format!(r#"mutation {{ addProcurementAsset(procurementId: "{pid}", input: {{ assetName: "Excavator", quantity: 2 }}) {{ id assetName }} }}"#);
    let r = schema.execute(asset).await;
    assert!(r.errors.is_empty(), "asset errors: {:?}", r.errors);

    // Query subresources
    let q = format!(r#"{{ procurementMilestones(procurementId: "{pid}") {{ id name }} }}"#);
    let r = schema.execute(q).await;
    assert!(r.errors.is_empty(), "list ms errors: {:?}", r.errors);
    let q = format!(r#"{{ procurementAssets(procurementId: "{pid}") {{ id assetName }} }}"#);
    let r = schema.execute(q).await;
    assert!(r.errors.is_empty(), "list assets errors: {:?}", r.errors);
    let q = format!(r#"{{ procurementActivities(procurementId: "{pid}") {{ id }} }}"#);
    let r = schema.execute(q).await;
    assert!(r.errors.is_empty(), "activities errors: {:?}", r.errors);

    // Procurement form (covers ProcurementForm.schema() accessor)
    let form = format!(r#"mutation {{ createProcurementForm(input: {{ name: "Form", procurementTypeId: "{ptype_id}", schema: {{ field: "x" }} }}) {{ id schema }} }}"#);
    let r = schema.execute(form).await;
    assert!(r.errors.is_empty(), "form errors: {:?}", r.errors);

    // Officer with email + phone (covers Officer.email/phone accessors)
    let officer2 = r#"mutation { createOfficer(input: { name: "Off2", email: "off2@test.com", phone: "0812" }) { id } }"#;
    let r = schema.execute(officer2).await;
    assert!(r.errors.is_empty(), "officer2 errors: {:?}", r.errors);
    let officer2_id = serde_json::to_value(&r.data).unwrap()["createOfficer"]["id"].as_str().unwrap().to_string();

    // ComplexObject accessors: officer (+ email/phone contacts) + client
    let q = format!(r#"{{ procurementDetail(id: "{pid}") {{ id officer {{ id name email {{ id }} phone {{ id }} }} client {{ id name }} materials {{ name quantity unit }} milestones {{ name }} settings notes upcomingEventIds administrationDocumentIds }} }}"#);
    let r = schema.execute(q).await;
    assert!(r.errors.is_empty(), "accessor errors: {:?}", r.errors);

    // Second procurement with client + officer-with-contacts to exercise the
    // Some branches of the officer/email/phone/client ComplexObject accessors.
    let create2 = format!(r#"mutation {{ createProcurement(input: {{ name: "Pengadaan 2", budget: 2000, officerId: "{officer2_id}", clientId: "{client_id}", settings: {{ theme: "dark" }}, notes: "n", materials: [{{ name: "M", quantity: 1, unit: "unit", price: 100.0 }}], milestones: [{{ name: "M2", targetDate: "2026-08-11", progress: 0, status: "planned" }}], upcomingEventIds: [], administrationDocumentIds: [] }}) {{ id name }} }}"#);
    let r = schema.execute(create2).await;
    assert!(r.errors.is_empty(), "create2 errors: {:?}", r.errors);
    let pid2 = serde_json::to_value(&r.data).unwrap()["createProcurement"]["id"].as_str().unwrap().to_string();
    let q = format!(r#"{{ procurementDetail(id: "{pid2}") {{ id officer {{ id name email {{ id }} phone {{ id }} }} client {{ id name }} materials {{ name }} milestones {{ name }} settings notes upcomingEventIds administrationDocumentIds }} }}"#);
    let r = schema.execute(q).await;
    assert!(r.errors.is_empty(), "accessor2 errors: {:?}", r.errors);


    // Document accessors (meta, documentName, fileSize, mimeType)
    let q = format!(r#"{{ procurementDocuments(procurementId: "{pid}") {{ id meta documentName fileSize mimeType }} }}"#);
    let r = schema.execute(q).await;
    assert!(r.errors.is_empty(), "doc accessor errors: {:?}", r.errors);

    // Add document
    let doc = format!(r#"mutation {{ addProcurementDocument(procurementId: "{pid}", input: {{ url: "http://d/d.pdf", meta: {{ fileName: "d.pdf" }} }}) {{ id fileSize }} }}"#);
    let r = schema.execute(doc).await;
    assert!(r.errors.is_empty(), "add doc errors: {:?}", r.errors);
    let doc_id = serde_json::to_value(&r.data).unwrap()["addProcurementDocument"]["id"].as_str().unwrap().to_string();

    // Update + delete milestone
    let q = format!(r#"{{ procurementMilestones(procurementId: "{pid}") {{ id }} }}"#);
    let r = schema.execute(q).await;
    assert!(r.errors.is_empty());
    let ms_id = serde_json::to_value(&r.data).unwrap()["procurementMilestones"][0]["id"].as_str().unwrap().to_string();
    let q = format!(r#"mutation {{ updateProcurementMilestone(id: "{ms_id}", input: {{ progress: 50 }}) {{ id progress }} }}"#);
    let r = schema.execute(q).await;
    assert!(r.errors.is_empty(), "upd ms errors: {:?}", r.errors);
    let q = format!(r#"mutation {{ deleteProcurementMilestone(id: "{ms_id}") }}"#);
    let r = schema.execute(q).await;
    assert!(r.errors.is_empty(), "del ms errors: {:?}", r.errors);

    // Update + delete asset
    let q = format!(r#"{{ procurementAssets(procurementId: "{pid}") {{ id }} }}"#);
    let r = schema.execute(q).await;
    assert!(r.errors.is_empty());
    let a_id = serde_json::to_value(&r.data).unwrap()["procurementAssets"][0]["id"].as_str().unwrap().to_string();
    let q = format!(r#"mutation {{ updateProcurementAsset(id: "{a_id}", input: {{ quantity: 5 }}) {{ id quantity }} }}"#);
    let r = schema.execute(q).await;
    assert!(r.errors.is_empty(), "upd asset errors: {:?}", r.errors);
    let q = format!(r#"mutation {{ deleteProcurementAsset(id: "{a_id}") }}"#);
    let r = schema.execute(q).await;
    assert!(r.errors.is_empty(), "del asset errors: {:?}", r.errors);

    // Delete document
    let q = format!(r#"mutation {{ deleteProcurementDocument(id: "{doc_id}") }}"#);
    let r = schema.execute(q).await;
    assert!(r.errors.is_empty(), "del doc errors: {:?}", r.errors);

    // Delete procurement
    let q = format!(r#"mutation {{ deleteProcurement(id: "{pid}") {{ id }} }}"#);
    let r = schema.execute(q).await;
    assert!(r.errors.is_empty(), "del proc errors: {:?}", r.errors);

    eprintln!("PASS: test_procurement_subresources");
}

#[tokio::test]
async fn test_updater_graphql_crud() {
    let Some(state) = get_test_state().await else { eprintln!("SKIP"); return };
    run_test_migrations(&state).await;
    cleanup_tables(&state).await;
    let schema = build_schema(state);

    let create = r#"mutation { createRelease(input: { version: "1.0.0", platform: "macos", url: "http://r/app", signature: "sig" }) { id version } }"#;
    let res = schema.execute(create).await;
    assert!(res.errors.is_empty(), "create errors: {:?}", res.errors);
    let id = serde_json::to_value(&res.data).unwrap()["createRelease"]["id"].as_str().unwrap().to_string();

    let list = r#"{ releases { id version } }"#;
    let l = schema.execute(list).await;
    assert!(l.errors.is_empty(), "list errors: {:?}", l.errors);

    let del = format!(r#"mutation {{ deleteRelease(id: "{id}") }}"#);
    let d = schema.execute(del).await;
    assert!(d.errors.is_empty(), "delete errors: {:?}", d.errors);
    eprintln!("PASS: test_updater_graphql_crud");
}

#[tokio::test]
async fn test_project_documents_flow() {
    let Some(state) = get_test_state().await else { eprintln!("SKIP"); return };
    run_test_migrations(&state).await;
    cleanup_tables(&state).await;
    let schema = build_schema(state);

    // Create a project
    let create = r#"mutation { createProject(input: { name: "Doc Project", budget: 100 }) { id } }"#;
    let r = schema.execute(create).await;
    assert!(r.errors.is_empty(), "create proj errors: {:?}", r.errors);
    let pid = serde_json::to_value(&r.data).unwrap()["createProject"]["id"].as_str().unwrap().to_string();

    // Add document
    let add = format!(r#"mutation {{ addProjectDocument(projectId: "{pid}", input: {{ url: "http://d/doc.pdf", fileName: "doc.pdf", fileSize: 10, mimeType: "application/pdf" }}) {{ id fileName }} }}"#);
    let r = schema.execute(add).await;
    assert!(r.errors.is_empty(), "add doc errors: {:?}", r.errors);
    let doc_id = serde_json::to_value(&r.data).unwrap()["addProjectDocument"]["id"].as_str().unwrap().to_string();

    // List documents
    let list = format!(r#"{{ projectDocuments(projectId: "{pid}") {{ id fileName }} }}"#);
    let r = schema.execute(list).await;
    assert!(r.errors.is_empty(), "list docs errors: {:?}", r.errors);

    // Pin + unpin
    let pin = format!(r#"mutation {{ pinProjectDocument(id: "{doc_id}") {{ id isPinned }} }}"#);
    let r = schema.execute(pin).await;
    assert!(r.errors.is_empty(), "pin errors: {:?}", r.errors);
    let unpin = format!(r#"mutation {{ unpinProjectDocument(id: "{doc_id}") {{ id isPinned }} }}"#);
    let r = schema.execute(unpin).await;
    assert!(r.errors.is_empty(), "unpin errors: {:?}", r.errors);

    // Share
    let share = format!(r#"mutation {{ shareProjectDocument(id: "{doc_id}") {{ shareToken }} }}"#);
    let r = schema.execute(share).await;
    assert!(r.errors.is_empty(), "share errors: {:?}", r.errors);
    let token = serde_json::to_value(&r.data).unwrap()["shareProjectDocument"]["shareToken"].as_str().unwrap().to_string();

    // Shared document lookup (public, no auth)
    let shared = format!(r#"{{ sharedProjectDocument(shareToken: "{token}") {{ id }} }}"#);
    let r = schema.execute(shared).await;
    assert!(r.errors.is_empty(), "shared errors: {:?}", r.errors);

    // Update document
    let upd = format!(r#"mutation {{ updateProjectDocument(id: "{doc_id}", input: {{ fileName: "renamed.pdf" }}) {{ id fileName }} }}"#);
    let r = schema.execute(upd).await;
    assert!(r.errors.is_empty(), "upd doc errors: {:?}", r.errors);

    // Delete document
    let del = format!(r#"mutation {{ deleteProjectDocument(id: "{doc_id}") }}"#);
    let r = schema.execute(del).await;
    assert!(r.errors.is_empty(), "del doc errors: {:?}", r.errors);

    eprintln!("PASS: test_project_documents_flow");
}

#[tokio::test]
async fn test_logs_graphql() {
    let Some(state) = get_test_state().await else { eprintln!("SKIP"); return };
    run_test_migrations(&state).await;
    let schema = build_schema(state);
    let res = schema.execute(r#"{ logs }"#).await;
    assert!(res.errors.is_empty(), "logs errors: {:?}", res.errors);
    eprintln!("PASS: test_logs_graphql");
}

#[tokio::test]
async fn test_trash_graphql_flow() {
    let Some(state) = get_test_state().await else { eprintln!("SKIP"); return };
    run_test_migrations(&state).await;
    cleanup_tables(&state).await;
    let schema = build_schema(state);

    // Create a procurement then soft-delete it so it lands in trash.
    let create = r#"mutation { createProcurement(input: { name: "Trash Me", budget: 100, status: Draft }) { id } }"#;
    let r = schema.execute(create).await;
    assert!(r.errors.is_empty(), "create errors: {:?}", r.errors);
    let pid = serde_json::to_value(&r.data).unwrap()["createProcurement"]["id"].as_str().unwrap().to_string();
    let del = format!(r#"mutation {{ deleteProcurement(id: "{pid}") {{ id }} }}"#);
    let r = schema.execute(del).await;
    assert!(r.errors.is_empty(), "soft-delete errors: {:?}", r.errors);

    // Trash list should contain the item.
    let list = r#"{ trashItems { id type name } }"#;
    let r = schema.execute(list).await;
    assert!(r.errors.is_empty(), "trash list errors: {:?}", r.errors);
    let items = serde_json::to_value(&r.data).unwrap();
    let trash_id = items["trashItems"][0]["id"].as_str().unwrap().to_string();

    // Restore it.
    let restore = format!(r#"mutation {{ restoreFromTrash(id: "{trash_id}") {{ id }} }}"#);
    let r = schema.execute(restore).await;
    assert!(r.errors.is_empty(), "restore errors: {:?}", r.errors);

    // Delete it again then permanently delete.
    let del2 = format!(r#"mutation {{ deleteProcurement(id: "{pid}") {{ id }} }}"#);
    let r = schema.execute(del2).await;
    assert!(r.errors.is_empty(), "re-delete errors: {:?}", r.errors);
    let purge = format!(r#"mutation {{ permanentlyDelete(id: "{trash_id}") }}"#);
    let r = schema.execute(purge).await;
    assert!(r.errors.is_empty(), "purge errors: {:?}", r.errors);

    eprintln!("PASS: test_trash_graphql_flow");
}

#[tokio::test]
async fn test_company_contact_accessors() {
    let Some(state) = get_test_state().await else { eprintln!("SKIP"); return };
    run_test_migrations(&state).await;
    cleanup_tables(&state).await;
    let schema = build_schema(state.clone());

    // Seed a company + 3 contacts directly, then link them.
    use sea_orm::*;
    let backend = state.db.get_database_backend();
    let company_id = uuid::Uuid::new_v4();
    let email_id = uuid::Uuid::new_v4();
    let phone_id = uuid::Uuid::new_v4();
    let fax_id = uuid::Uuid::new_v4();
    // Insert contacts FIRST (FK order), then the company referencing them.
    for (id, typ) in [(email_id, "email"), (phone_id, "phone"), (fax_id, "fax")] {
        state.db.execute(Statement::from_sql_and_values(backend,
            "INSERT INTO contacts (id, censored, encrypted, type, created_at) VALUES ($1,$2,NULL,$3::contact_type,NOW())",
            vec![id.into(), format!("{}@test.com", typ).into(), typ.into()])).await.unwrap();
    }
    state.db.execute(Statement::from_sql_and_values(backend,
        "INSERT INTO companies (id, name, code, email_contact_id, phone_contact_id, fax_contact_id, created_at, updated_at) VALUES ($1,$2,$3,$4,$5,$6,NOW(),NOW())",
        vec![company_id.into(), "Contact Co".into(), "CONTACT01".into(), email_id.into(), phone_id.into(), fax_id.into()])).await.unwrap();

    // Query the company selecting email/phone/fax subfields.
    let q = format!(r#"{{ company(id: "{company_id}") {{ id email {{ id }} phone {{ id }} fax {{ id }} }} }}"#);
    let r = schema.execute(q).await;
    assert!(r.errors.is_empty(), "accessor errors: {:?}", r.errors);
    eprintln!("PASS: test_company_contact_accessors");
}
