//! Rocket REST endpoint integration tests.
//!
//! These build the full Rocket app with a per-test DB and hit the REST API
//! via Rocket's local client, covering the REST controllers (ticket, banner).

use crate::test_helpers::*;
use rocket::local::blocking::Client;

fn make_client(state: crate::AppState) -> Client {
    Client::tracked(crate::build_rocket(state)).expect("failed to build rocket client")
}

#[test]
fn test_ticket_rest_crud() {
    let runtime = tokio::runtime::Runtime::new().unwrap();
    let state = runtime.block_on(async {
        let Some(s) = get_test_state().await else { return None };
        run_test_migrations(&s).await;
        cleanup_tables(&s).await;
        Some(s)
    });
    let Some(state) = state else { eprintln!("SKIP"); return };

    let client = make_client(state);

    // Create
    let create = client
        .post("/api/tickets")
        .header(rocket::http::ContentType::JSON)
        .body(r#"{"title": "REST Ticket", "description": "via rest"}"#)
        .dispatch();
    assert_eq!(create.status(), rocket::http::Status::Ok);
    let body = create.into_string().unwrap();
    let v: serde_json::Value = serde_json::from_str(&body).unwrap();
    assert_eq!(v["success"], true);
    let id = v["data"]["id"].as_str().unwrap().to_string();

    // List
    let list = client.get("/api/tickets?limit=10").dispatch();
    assert_eq!(list.status(), rocket::http::Status::Ok);
    let lv: serde_json::Value = serde_json::from_str(&list.into_string().unwrap()).unwrap();
    assert_eq!(lv["success"], true);

    // Get by id
    let get = client.get(format!("/api/tickets/{id}")).dispatch();
    assert_eq!(get.status(), rocket::http::Status::Ok);

    // Get by invalid id -> error
    let bad = client.get("/api/tickets/not-a-uuid").dispatch();
    let bv: serde_json::Value = serde_json::from_str(&bad.into_string().unwrap()).unwrap();
    assert_eq!(bv["success"], false);

    // Update
    let upd = client
        .put(format!("/api/tickets/{id}"))
        .header(rocket::http::ContentType::JSON)
        .body(r#"{"title": "Updated REST"}"#)
        .dispatch();
    assert_eq!(upd.status(), rocket::http::Status::Ok);

    // Get by number (extract from create response)
    if let Some(num) = v["data"]["ticket_number"].as_str() {
        let by_num = client.get(format!("/api/tickets/number/{num}")).dispatch();
        assert_eq!(by_num.status(), rocket::http::Status::Ok);
    }

    // Delete
    let del = client.delete(format!("/api/tickets/{id}")).dispatch();
    assert_eq!(del.status(), rocket::http::Status::Ok);
    eprintln!("PASS: test_ticket_rest_crud");
}

#[test]
fn test_health_endpoint() {
    let runtime = tokio::runtime::Runtime::new().unwrap();
    let state = runtime.block_on(async {
        let Some(s) = get_test_state().await else { return None };
        Some(s)
    });
    let Some(state) = state else { eprintln!("SKIP"); return };
    let client = make_client(state);

    let res = client.get("/api/health").dispatch();
    assert_eq!(res.status(), rocket::http::Status::Ok);
    eprintln!("PASS: test_health_endpoint");
}

#[test]
fn test_banner_rest_crud() {
    let runtime = tokio::runtime::Runtime::new().unwrap();
    let state = runtime.block_on(async {
        let Some(s) = get_test_state().await else { return None };
        run_test_migrations(&s).await;
        cleanup_tables(&s).await;
        Some(s)
    });
    let Some(state) = state else { eprintln!("SKIP"); return };
    let client = make_client(state);

    // Create
    let create = client
        .post("/api/banners")
        .header(rocket::http::ContentType::JSON)
        .body(r#"{"title": "REST Banner", "content": "hello"}"#)
        .dispatch();
    let body = create.into_string().unwrap();
    let v: serde_json::Value = serde_json::from_str(&body).unwrap();
    assert_eq!(v["success"], true);
    let id = v["data"]["id"].as_str().unwrap().to_string();

    // List
    let list = client.get("/api/banners").dispatch();
    let lv: serde_json::Value = serde_json::from_str(&list.into_string().unwrap()).unwrap();
    assert_eq!(lv["success"], true);

    // Get by id
    let get = client.get(format!("/api/banners/{id}")).dispatch();
    assert_eq!(get.status(), rocket::http::Status::Ok);

    // Update
    let upd = client
        .put(format!("/api/banners/{id}"))
        .header(rocket::http::ContentType::JSON)
        .body(r#"{"title": "Updated REST Banner"}"#)
        .dispatch();
    assert_eq!(upd.status(), rocket::http::Status::Ok);

    // Delete
    let del = client.delete(format!("/api/banners/{id}")).dispatch();
    assert_eq!(del.status(), rocket::http::Status::Ok);
    eprintln!("PASS: test_banner_rest_crud");
}

#[test]
fn test_graphql_endpoint_http() {
    let runtime = tokio::runtime::Runtime::new().unwrap();
    let state = runtime.block_on(async {
        let Some(s) = get_test_state().await else { return None };
        run_test_migrations(&s).await;
        cleanup_tables(&s).await;
        Some(s)
    });
    let Some(state) = state else { eprintln!("SKIP"); return };
    let client = make_client(state);

    // POST to /graphql with a simple query; exercises graphql_handler +
    // PcFingerprint + IdempotencyKey request guards.
    let res = client
        .post("/graphql")
        .header(rocket::http::ContentType::JSON)
        .body(r#"{"query": "{ __typename }"}"#)
        .dispatch();
    assert_eq!(res.status(), rocket::http::Status::Ok);
    eprintln!("PASS: test_graphql_endpoint_http");
}

#[test]
fn test_updater_rest_check_update() {
    let runtime = tokio::runtime::Runtime::new().unwrap();
    let state = runtime.block_on(async {
        let Some(s) = get_test_state().await else { return None };
        run_test_migrations(&s).await;
        cleanup_tables(&s).await;
        // Create an active release via service
        use crate::features::updater::service::UpdaterService;
        use crate::features::updater::types::CreateReleaseInput;
        let _ = UpdaterService::create_release(
            &s,
            CreateReleaseInput {
                version: "2.0.0".into(),
                notes: Some("new".into()),
                platform: "darwin-aarch64".into(),
                url: "http://r/app".into(),
                signature: "sig".into(),
                is_active: Some(true),
            },
        ).await;
        Some(s)
    });
    let Some(state) = state else { eprintln!("SKIP"); return };
    let client = make_client(state);

    // Older version -> should find newer release (200)
    let res = client.get("/api/update/darwin-aarch64/1.0.0").dispatch();
    assert_eq!(res.status(), rocket::http::Status::Ok);

    // Newer version -> 204 No Content
    let res = client.get("/api/update/darwin-aarch64/3.0.0").dispatch();
    assert_eq!(res.status(), rocket::http::Status::NoContent);
    eprintln!("PASS: test_updater_rest_check_update");
}

#[test]
fn test_root_and_playground() {
    let runtime = tokio::runtime::Runtime::new().unwrap();
    let state = runtime.block_on(async {
        let Some(s) = get_test_state().await else { return None };
        run_test_migrations(&s).await;
        Some(s)
    });
    let Some(state) = state else { eprintln!("SKIP"); return };
    let client = make_client(state);

    // GET / redirects to playground (SeeOther 303)
    let res = client.get("/").dispatch();
    assert_eq!(res.status(), rocket::http::Status::SeeOther);

    // GET /graphql (rank 2) serves the playground HTML
    let res = client.get("/graphql").dispatch();
    assert!(res.status() == rocket::http::Status::Ok);
    let body = res.into_string().unwrap_or_default();
    assert!(body.contains("graphql"), "playground should reference graphql");
    eprintln!("PASS: test_root_and_playground");
}

#[test]
fn test_upload_rest_missing_boundary() {
    // POST /api/upload without multipart boundary -> 400.
    let runtime = tokio::runtime::Runtime::new().unwrap();
    let state = runtime.block_on(async {
        let Some(s) = get_test_state().await else { return None };
        run_test_migrations(&s).await;
        cleanup_tables(&s).await;
        Some(s)
    });
    let Some(state) = state else { eprintln!("SKIP"); return };
    let client = make_client(state);

    let res = client
        .post("/api/upload")
        .header(rocket::http::ContentType::JSON) // not multipart
        .body(r#"{}"#)
        .dispatch();
    // Either missing boundary (400) or wrong content-type handling.
    assert!(res.status().code == 400 || res.status().code == 415);
    eprintln!("PASS: test_upload_rest_missing_boundary");
}

