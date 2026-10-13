//! Tests for the logs feature (Redis-backed action log).
//!
//! `mod.rs` already has two smoke tests that assert the writer does not panic.
//! This file covers the behaviour those tests skip: the entry format, the
//! `LPUSH` ordering, the `LTRIM 0 19` retention window, and the `logs` query
//! resolver.
//!
//! IMPORTANT: unlike PostgreSQL, Redis is *not* isolated per test — every test
//! in the suite shares `civly:actions` on db 0, and `cargo test` runs in
//! parallel. These tests therefore assert on unique per-test markers and on
//! relative ordering rather than on absolute list lengths.

use crate::features::logs::log_action_to_redis;
use crate::graphql::{MutationRoot, QueryRoot, SubscriptionRoot};
use crate::idempotency::IdempotencyKey;
use crate::middleware::PcFingerprint;
use crate::test_helpers::*;
use crate::AppState;
use async_graphql::Schema;
use redis::AsyncCommands;

const KEY: &str = "civly:actions";

async fn admin_state() -> Option<AppState> {
    let state = get_test_state().await?;
    run_test_migrations(&state).await;
    Some(state)
}

fn build_schema(state: AppState) -> Schema<QueryRoot, MutationRoot, SubscriptionRoot> {
    Schema::build(QueryRoot::default(), MutationRoot::default(), SubscriptionRoot::default())
        .data(state)
        .data(IdempotencyKey(None))
        .data(PcFingerprint(Some("test-fp".into())))
        .finish()
}

async fn raw_list(state: &AppState) -> Vec<String> {
    let mut conn = state
        .redis_client
        .get_multiplexed_tokio_connection()
        .await
        .expect("redis connection");
    conn.lrange(KEY, 0, -1).await.expect("lrange")
}

/// A marker string that cannot collide with another test's writes.
fn marker(tag: &str) -> String {
    format!("{}-{}", tag, uuid::Uuid::new_v4())
}

/// Index of the entry whose action part equals `needle`.
fn index_of(entries: &[String], needle: &str) -> Option<usize> {
    entries.iter().position(|e| e.ends_with(&format!("| {needle}")))
}

// ── Writer behaviour ────────────────────────────────────────────────────────

#[rocket::async_test]
async fn test_log_action_pushes_a_formatted_entry() {
    let Some(state) = admin_state().await else {
        eprintln!("SKIP: no DB/Redis connection available");
        return;
    };
    let tag = marker("fmt");

    log_action_to_redis(&state.redis_client, &tag).await;

    let entries = raw_list(&state).await;
    let pos = index_of(&entries, &tag)
        .unwrap_or_else(|| panic!("entry for {tag} must be present, got {entries:?}"));
    let entry = &entries[pos];

    let (ts, action) = entry.split_once(" | ").expect("entry must contain ' | '");
    assert_eq!(action, tag, "action part must round-trip verbatim");
    assert!(
        chrono::DateTime::parse_from_rfc3339(ts).is_ok(),
        "timestamp prefix must be RFC3339, got: {ts}"
    );
}

#[rocket::async_test]
async fn test_log_action_prepends_newest_first() {
    let Some(state) = admin_state().await else {
        eprintln!("SKIP: no DB/Redis connection available");
        return;
    };
    let first = marker("order-first");
    let second = marker("order-second");

    log_action_to_redis(&state.redis_client, &first).await;
    log_action_to_redis(&state.redis_client, &second).await;

    let entries = raw_list(&state).await;
    let i_first = index_of(&entries, &first).expect("first entry present");
    let i_second = index_of(&entries, &second).expect("second entry present");
    assert!(
        i_second < i_first,
        "LPUSH means the newest action lands at a lower index ({i_first} vs {i_second})"
    );
}

#[rocket::async_test]
async fn test_log_action_trims_to_twenty_entries() {
    let Some(state) = admin_state().await else {
        eprintln!("SKIP: no DB/Redis connection available");
        return;
    };

    // Push 30 entries carrying this test's unique prefix. Assertions below are
    // written to hold under any interleaving with parallel tests sharing the
    // key: concurrent writes can only *shrink* this test's share of the window.
    let tag = marker("trim");
    let pushed: Vec<String> = (0..30)
        .map(|i| format!("{tag}-{i}"))
        .collect();
    for action in &pushed {
        log_action_to_redis(&state.redis_client, action).await;
    }

    let entries = raw_list(&state).await;
    assert!(
        entries.len() <= 20,
        "the log is capped at 20 entries by LTRIM 0 19, got {}",
        entries.len()
    );

    // Survivors of this test's pushes must be a contiguous *suffix* of the
    // sequence: LPUSH drops the oldest, LTRIM keeps the newest.
    let surviving: Vec<usize> = (0..pushed.len())
        .filter(|i| index_of(&entries, &pushed[*i]).is_some())
        .collect();
    assert!(
        surviving.len() < pushed.len(),
        "30 pushes into a 20-entry window must evict some of them, {} survived",
        surviving.len()
    );
    assert!(
        surviving
            .iter()
            .copied()
            .eq((pushed.len() - surviving.len())..pushed.len()),
        "surviving entries must be exactly the newest {}..{}, got {:?}",
        pushed.len() - surviving.len(),
        pushed.len() - 1,
        surviving
    );

    // The first 10 can never survive a 20-entry window.
    for i in 0..10 {
        assert!(
            index_of(&entries, &pushed[i]).is_none(),
            "{i} is outside any 20-entry retention window and must be dropped"
        );
    }

    // Relative ordering of survivors still follows newest-first.
    for pair in surviving.windows(2) {
        let (older, newer) = (pair[0], pair[1]);
        assert!(
            index_of(&entries, &pushed[newer]).unwrap()
                < index_of(&entries, &pushed[older]).unwrap(),
            "newer entry {newer} must sit at a lower index than older entry {older}"
        );
    }
}

// ── LogsQuery resolver ──────────────────────────────────────────────────────

#[rocket::async_test]
async fn test_logs_resolver_returns_entries_newest_first() {
    let Some(state) = admin_state().await else {
        eprintln!("SKIP: no DB/Redis connection available");
        return;
    };
    let schema = build_schema(state.clone());
    let first = marker("res-a");
    let second = marker("res-b");

    log_action_to_redis(&state.redis_client, &first).await;
    log_action_to_redis(&state.redis_client, &second).await;

    let res = schema.execute("{ logs }").await;
    assert!(res.errors.is_empty(), "logs errors: {:?}", res.errors);
    let rows = res.data.into_json().unwrap();
    let logs: Vec<String> = rows["logs"]
        .as_array()
        .expect("logs must be a list")
        .iter()
        .map(|v| v.as_str().unwrap_or_default().to_string())
        .collect();

    let i_first = logs
        .iter()
        .position(|e| e.ends_with(&format!("| {first}")))
        .expect("first entry present in resolver output");
    let i_second = logs
        .iter()
        .position(|e| e.ends_with(&format!("| {second}")))
        .expect("second entry present in resolver output");
    assert!(
        i_second < i_first,
        "resolver must preserve the newest-first order"
    );
}

#[rocket::async_test]
async fn test_logs_resolver_returns_plain_strings() {
    let Some(state) = admin_state().await else {
        eprintln!("SKIP: no DB/Redis connection available");
        return;
    };
    let schema = build_schema(state.clone());
    let tag = marker("plain");

    log_action_to_redis(&state.redis_client, &tag).await;

    let res = schema.execute("{ logs }").await;
    assert!(res.errors.is_empty(), "logs errors: {:?}", res.errors);
    let rows = res.data.into_json().unwrap();
    let arr = rows["logs"].as_array().expect("logs is a list");
    assert!(!arr.is_empty(), "logs must not be empty");
    assert!(
        arr.iter().all(|v| v.is_string()),
        "every entry must serialise as a plain string, not an object"
    );
}

#[rocket::async_test]
async fn test_logs_resolver_without_app_state_errors() {
    // The resolver reads AppState from the context; without it the resolver
    // must return a GraphQL error rather than panicking.
    let schema = Schema::build(QueryRoot::default(), MutationRoot::default(), SubscriptionRoot::default())
        .finish();
    let res = schema.execute("{ logs }").await;
    assert!(!res.errors.is_empty(), "missing AppState must error");
}

#[rocket::async_test]
async fn test_log_action_tolerates_unreachable_redis() {
    // Point at a closed port: the writer swallows the error by design, so the
    // only contract is "does not panic and does not hang".
    if let Ok(client) = redis::Client::open("redis://127.0.0.1:6399") {
        log_action_to_redis(&client, "unreachable").await;
        log_action_to_redis(&client, "unreachable again").await;
    }
}